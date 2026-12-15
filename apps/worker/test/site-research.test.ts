import { describe, expect, it } from "vitest";
import { MockLinkedInProvider } from "@le/linkedin";
import { checkSiteFacts, EMPTY_SITE_FACTS, sellerBrief, type SiteFacts } from "@le/shared";
import { FakeDb } from "./fake-db.js";
import type { WorkerContext } from "../src/context.js";
import {
  crawlSite,
  extractLinks,
  navLabels,
  pageText,
  parseRobots,
  rankPage,
  robotsAllows,
  type PageFetcher,
} from "../src/site-crawl.js";
import {
  companyPageText,
  openSiteResearch,
  queueCompanyPageResearch,
  runSiteResearch,
  SITE_UNREADABLE,
  type SiteResearchJob,
} from "../src/jobs/site-research.js";

/*
 * Rule 74: "Scrape my website" reads the site properly — the page given, the
 * site's own links and sitemap, robots.txt obeyed, the nav and footer kept —
 * and every fact it writes down carries a page that was actually read.
 */

const WORKSPACE = "11111111-1111-4111-8111-111111111111";
const USER = "77777777-7777-4777-8777-777777777777";

const HOME = `<html><head><title>Lee Plumbing</title></head><body>
<nav><a href="/services/drain-cleaning">Drain cleaning</a><a href="/services/water-heaters">Water heaters</a><a href="/pricing">Pricing</a><a href="/private/x">Staff</a></nav>
<main><h1>Plumbing for Charlotte homes</h1><p>Same-day repairs for homeowners and property managers across Charlotte.</p>
<a href="https://other.example.com/">Partner</a><a href="/blog/post-1">Post 1</a><a href="/blog/post-2">Post 2</a><a href="/blog/post-3">Post 3</a><a href="/blog/post-4">Post 4</a>
<a href="/logo.png">logo</a><a href="/login">Log in</a><a href="#top">Top</a></main>
<footer><a href="/case-studies">Case studies</a><a href="/about">About us</a></footer>
<script>var junk = "never read";</script></body></html>`;

function page(title: string, body: string): string {
  return `<html><head><title>${title}</title></head><body><nav><a href="/">Home</a></nav><main>${body}</main></body></html>`;
}

function site(overrides: Record<string, string | null> = {}): { fetcher: PageFetcher; asked: string[] } {
  const pages: Record<string, string | null> = {
    "https://leeplumbing.com/robots.txt": "User-agent: *\nDisallow: /private/\nSitemap: https://leeplumbing.com/sitemap.xml",
    "https://leeplumbing.com/sitemap.xml": `<urlset><url><loc>https://leeplumbing.com/faq</loc></url><url><loc>https://elsewhere.com/x</loc></url></urlset>`,
    "https://leeplumbing.com/": HOME,
    "https://leeplumbing.com/services/drain-cleaning": page("Drain cleaning", "<p>Drain cleaning from $149. Hydro jetting for main lines.</p>"),
    "https://leeplumbing.com/services/water-heaters": page("Water heaters", "<p>Tank and tankless water heater installs.</p>"),
    "https://leeplumbing.com/pricing": page("Pricing", "<p>Service call $89. Drain cleaning from $149.</p>"),
    "https://leeplumbing.com/case-studies": page("Case studies", "<p>Oak Street Apartments: 40 units re-piped in two weeks.</p>"),
    "https://leeplumbing.com/about": page("About", "<p>Family owned since 1998.</p>"),
    "https://leeplumbing.com/faq": page("FAQ", "<p>Do you work weekends? Yes.</p>"),
    "https://leeplumbing.com/blog/post-1": page("Post 1", "<p>Winter pipes.</p>"),
    "https://leeplumbing.com/blog/post-2": page("Post 2", "<p>Water pressure.</p>"),
    "https://leeplumbing.com/blog/post-3": page("Post 3", "<p>Leaks.</p>"),
    "https://leeplumbing.com/blog/post-4": page("Post 4", "<p>Toilets.</p>"),
    ...overrides,
  };
  const asked: string[] = [];
  const fetcher: PageFetcher = async (url) => {
    asked.push(url);
    const body = pages[url];
    if (body === undefined || body === null) return { ok: false, reason: "the site answered 404" };
    const contentType = url.endsWith(".txt") ? "text/plain" : url.endsWith(".xml") ? "application/xml" : "text/html; charset=utf-8";
    return { ok: true, url, contentType, body };
  };
  return { fetcher, asked };
}

describe("reading a website", () => {
  it("keeps the nav and footer, where a small business lists its services", () => {
    expect(navLabels(HOME)).toEqual(expect.arrayContaining(["Drain cleaning", "Water heaters", "Case studies"]));
    const text = pageText(HOME);
    expect(text).toContain("Drain cleaning");
    expect(text).toContain("Case studies");
    expect(text).not.toContain("never read");
  });

  it("follows only the same site's pages, never files, fragments or another host", () => {
    const links = extractLinks(HOME, "https://leeplumbing.com/");
    expect(links).toContain("https://leeplumbing.com/pricing");
    expect(links.some((l) => l.includes("other.example.com"))).toBe(false);
    expect(links.some((l) => l.endsWith(".png"))).toBe(false);
    expect(links.some((l) => l.includes("#"))).toBe(false);
  });

  it("obeys robots.txt: the longest rule wins and Allow wins a tie", () => {
    const rules = parseRobots("User-agent: *\nDisallow: /private/\nAllow: /private/ok\nDisallow: /*.php$");
    expect(robotsAllows(rules, "/private/x")).toBe(false);
    expect(robotsAllows(rules, "/private/ok/page")).toBe(true);
    expect(robotsAllows(rules, "/index.php")).toBe(false);
    expect(robotsAllows(rules, "/services")).toBe(true);
    expect(robotsAllows(parseRobots(""), "/anything")).toBe(true);
  });

  it("ranks the pages that say what is sold above the blog, and never reads a login", () => {
    expect(rankPage("https://a.com/services/x")).toBeGreaterThan(rankPage("https://a.com/blog/x"));
    expect(rankPage("https://a.com/pricing")).toBeGreaterThan(rankPage("https://a.com/contact"));
    expect(rankPage("https://a.com/login")).toBe(0);
  });

  it("walks the site: services, pricing, proof and the sitemap, robots obeyed, blog capped", async () => {
    const { fetcher, asked } = site();
    const result = await crawlSite("leeplumbing.com", fetcher);
    const urls = result.pages.map((p) => p.url);
    expect(urls[0]).toBe("https://leeplumbing.com/");
    expect(urls).toEqual(
      expect.arrayContaining([
        "https://leeplumbing.com/services/drain-cleaning",
        "https://leeplumbing.com/pricing",
        "https://leeplumbing.com/case-studies",
        "https://leeplumbing.com/faq",
      ]),
    );
    // Robots said no, and it was not read.
    expect(asked).not.toContain("https://leeplumbing.com/private/x");
    expect(result.blockedByRobots).toContain("https://leeplumbing.com/private/x");
    // At most three blog posts.
    expect(urls.filter((u) => u.includes("/blog/")).length).toBeLessThanOrEqual(3);
    // Never another host, from the links or the sitemap.
    expect(asked.some((u) => u.includes("elsewhere.com") || u.includes("other.example.com"))).toBe(false);
  });

  it("stops at the page cap", async () => {
    const { fetcher } = site();
    const result = await crawlSite("https://leeplumbing.com", fetcher, { maxPages: 3 });
    expect(result.pages).toHaveLength(3);
  });

  it("reports a page that failed instead of throwing", async () => {
    const { fetcher } = site({ "https://leeplumbing.com/pricing": null });
    const result = await crawlSite("https://leeplumbing.com", fetcher);
    expect(result.failed).toContainEqual({ url: "https://leeplumbing.com/pricing", reason: "the site answered 404" });
  });
});

describe("site facts carry a page that was read", () => {
  const read = ["https://leeplumbing.com/", "https://leeplumbing.com/pricing"];
  const facts: SiteFacts = {
    services: [
      { name: "Drain cleaning", description: "Clears blocked drains.", price: "from $149", sourceUrl: "https://www.leeplumbing.com/pricing/" },
      { name: "Gas fitting", description: "Invented.", price: null, sourceUrl: "https://leeplumbing.com/gas" },
    ],
    pricing: { published: true, summary: "Service call $89", sourceUrl: "https://leeplumbing.com/made-up" },
    whoTheyServe: [{ text: "Homeowners in Charlotte", sourceUrl: "https://leeplumbing.com/" }],
    proof: [{ kind: "case_study", text: "40 units re-piped", client: "Oak Street", sourceUrl: "https://leeplumbing.com/case-studies" }],
    differentiators: [],
    tone: { summary: "Plain.", samples: ["a", "b", "c", "d"] },
  };

  it("drops a fact whose source was never read, and stores the read page's own address", () => {
    const checked = checkSiteFacts(facts, read);
    expect(checked.services.map((s) => s.name)).toEqual(["Drain cleaning"]);
    expect(checked.services[0]!.sourceUrl).toBe("https://leeplumbing.com/pricing");
    expect(checked.proof).toHaveLength(0);
    expect(checked.tone.samples).toHaveLength(3);
  });

  it("never claims a published price without a page that was read", () => {
    expect(checkSiteFacts(facts, read).pricing).toEqual({ published: false, summary: "Not published", sourceUrl: null });
  });

  it("hands writers only confirmed facts", () => {
    const spec = { companyName: "Lee", oneLiner: "Plumbing.", offering: "Repairs.", proofPoints: ["p"], differentiators: [], pricingModel: "unknown", siteFacts: checkSiteFacts(facts, read) };
    expect(sellerBrief(spec, { confirmed: true })!.services[0]).toMatch(/Drain cleaning/);
    const unconfirmed = sellerBrief(spec, { confirmed: false })!;
    expect(unconfirmed.services).toEqual(["Repairs."]);
    expect(unconfirmed.confirmed).toBe(false);
  });
});

function ctxWith(db: FakeDb, facts: SiteFacts | Error = EMPTY_SITE_FACTS) {
  const calls: Array<{ user: string }> = [];
  return {
    calls,
    ctx: {
      db: db.asDb(),
      linkedin: new MockLinkedInProvider(),
      agentsFor: () => ({
        client: {
          models: { writer: "w", classifier: "c" },
          complete: async (request: { user: string }) => {
            calls.push(request);
            if (facts instanceof Error) throw facts;
            return { usage: { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0 }, refusal: null, incomplete: null, parsed: facts };
          },
        },
      }),
    } as unknown as WorkerContext,
  };
}

describe("the research run", () => {
  function seeded() {
    const db = new FakeDb();
    db.seed("business_profiles", [{ id: "bp", workspace_id: WORKSPACE, website_url: "https://leeplumbing.com", spec: {}, approved_at: null, created_at: "2026-12-01T00:00:00Z" }]);
    db.seed("events", []);
    db.seed("website_research", []);
    return db;
  }

  it("stores the pages and the checked facts as a draft, and approves nothing", async () => {
    const db = seeded();
    const { ctx, calls } = ctxWith(db, {
      ...EMPTY_SITE_FACTS,
      services: [{ name: "Drain cleaning", description: "Clears drains.", price: "from $149", sourceUrl: "https://leeplumbing.com/pricing" }],
    });
    const opened = await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER });
    expect("id" in opened).toBe(true);
    const id = (opened as { id: string }).id;
    const { fetcher } = site();
    const out = await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: id }, fetcher);
    expect(out.status).toBe("done");
    const row = db.find("website_research", { id })!;
    expect(row.status).toBe("done");
    expect((row.pages as unknown[]).length).toBeGreaterThan(4);
    expect((row.facts as SiteFacts).services[0]!.name).toBe("Drain cleaning");
    expect(row.business_profile_id).toBe("bp");
    // The extractor was handed the menu, not only the body copy.
    expect(calls[0]!.user).toContain("Site menu and footer links");
    // A draft: nobody confirmed it, so the business profile is not approved.
    expect(db.find("business_profiles", { id: "bp" })!.approved_at).toBeNull();
    expect(row.confirmed_at ?? null).toBeNull();
  });

  it("fails in words when no page could be read", async () => {
    const db = seeded();
    const { ctx } = ctxWith(db);
    const id = ((await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER })) as { id: string }).id;
    const out = await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: id }, async () => ({ ok: false, reason: "no response" }));
    expect(out.status).toBe("failed");
    expect(db.find("website_research", { id })!.error).toBe(SITE_UNREADABLE);
  });

  it("never runs another workspace's research row", async () => {
    const db = seeded();
    db.seed("website_research", [{ id: "other", workspace_id: "99999999-9999-4999-8999-999999999999", url: "https://x.com", status: "queued" }]);
    const { ctx } = ctxWith(db);
    const out = await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: "other" }, site().fetcher);
    expect(out.status).toBe("failed");
    expect(db.find("website_research", { id: "other" })!.status).toBe("queued");
  });

  it("asks for an address before reading anything", async () => {
    const db = new FakeDb();
    db.seed("business_profiles", []);
    const { ctx } = ctxWith(db);
    expect(await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER })).toEqual({ error: "Add your website address first." });
  });
});

/*
 * Rule 78: the company's LinkedIn page is read through the rep's connected
 * account, once, beside the website, and a failed read never costs the run.
 */
describe("the company's LinkedIn page", () => {
  const ACCOUNT = "acc-1";
  const COMPANY = {
    id: "co-1",
    name: "Lee Plumbing",
    description: "Family plumbers serving Charlotte property managers since 1998.",
    industry: "Construction",
    size: "11-50",
    website: "https://leeplumbing.com",
    specialties: ["Re-piping", "Water heaters"],
  };

  function seeded(opts: { website?: string | null; linkedin?: string | null; account?: boolean } = {}) {
    const db = new FakeDb();
    db.seed("business_profiles", [
      {
        id: "bp",
        workspace_id: WORKSPACE,
        website_url: opts.website === undefined ? "https://leeplumbing.com" : opts.website,
        linkedin_company_url: opts.linkedin === undefined ? "linkedin.com/company/lee-plumbing/about/" : opts.linkedin,
        spec: {},
        approved_at: null,
        created_at: "2026-12-01T00:00:00Z",
      },
    ]);
    db.seed("workspaces", [{ id: WORKSPACE, onboarding: {} }]);
    db.seed(
      "linkedin_accounts",
      opts.account === false ? [] : [{ id: "la", workspace_id: WORKSPACE, user_id: USER, provider_account_id: ACCOUNT, status: "active" }],
    );
    db.seed("events", []);
    db.seed("website_research", []);
    return db;
  }

  function withCompany(db: FakeDb, facts: SiteFacts = EMPTY_SITE_FACTS) {
    const built = ctxWith(db, facts);
    const linkedin = built.ctx.linkedin as unknown as MockLinkedInProvider;
    linkedin.companies["lee-plumbing"] = COMPANY;
    return { ...built, linkedin };
  }

  it("reads the page through the rep's account, first, cited by its LinkedIn address", async () => {
    const db = seeded();
    const linkedinFact = {
      ...EMPTY_SITE_FACTS,
      services: [{ name: "Re-piping", description: "Whole-building re-pipes.", price: null, sourceUrl: "https://www.linkedin.com/company/lee-plumbing/" }],
    } as SiteFacts;
    const { ctx, calls, linkedin } = withCompany(db, linkedinFact);
    const id = ((await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER })) as { id: string }).id;
    const out = await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: id }, site().fetcher);
    expect(out.status).toBe("done");
    expect(linkedin.companyReads).toEqual(["lee-plumbing"]);
    const row = db.find("website_research", { id })!;
    const pages = row.pages as Array<{ url: string; text: string }>;
    expect(pages[0]!.url).toBe("https://www.linkedin.com/company/lee-plumbing/");
    expect(pages[0]!.text).toContain("Charlotte property managers");
    expect(pages.length).toBeGreaterThan(4);
    // The extractor may cite it, and a fact citing it survives the check.
    expect(calls[0]!.user).toContain("https://www.linkedin.com/company/lee-plumbing/");
    expect((row.facts as SiteFacts).services[0]!.sourceUrl).toBe("https://www.linkedin.com/company/lee-plumbing/");
    expect(db.rows("events").some((e) => e.name === "site_research.linkedin_read")).toBe(true);
  });

  it("goes on with the website when the page cannot be read, and says so in an event", async () => {
    const db = seeded();
    const { ctx, linkedin } = withCompany(db);
    delete linkedin.companies["lee-plumbing"];
    const id = ((await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER })) as { id: string }).id;
    const out = await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: id }, site().fetcher);
    expect(out.status).toBe("done");
    const pages = db.find("website_research", { id })!.pages as Array<{ url: string }>;
    expect(pages.some((p) => p.url.includes("linkedin.com/company"))).toBe(false);
    const failed = db.rows("events").find((e) => e.name === "site_research.linkedin_failed");
    expect(failed?.payload).toEqual({ slug: "lee-plumbing" });
    // The rep's own profile was still read, and is still worth having.
    expect(pages.some((p) => p.url === "https://www.linkedin.com/in/test-rep")).toBe(true);
  });

  it("reads nothing on LinkedIn without a connected account", async () => {
    const db = seeded({ account: false });
    const { ctx, linkedin } = withCompany(db);
    const id = ((await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER })) as { id: string }).id;
    await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: id }, site().fetcher);
    expect(linkedin.companyReads).toEqual([]);
  });

  it("starts from the page alone when there is no website, and never fetches linkedin.com", async () => {
    const db = seeded({ website: null });
    const { ctx } = withCompany(db);
    const opened = (await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER })) as { id: string };
    expect(db.find("website_research", { id: opened.id })!.url).toBe("https://www.linkedin.com/company/lee-plumbing/");
    const { fetcher, asked } = site();
    const out = await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: opened.id }, fetcher);
    expect(out.status).toBe("done");
    expect(asked).toEqual([]);
    // The company page, then the rep's own profile; nothing fetched.
    expect((db.find("website_research", { id: opened.id })!.pages as Array<{ url: string }>).map((p) => p.url)).toEqual([
      "https://www.linkedin.com/company/lee-plumbing/",
      "https://www.linkedin.com/in/test-rep",
    ]);
  });

  it("queues one run when an account connects, and never a second for the same page", async () => {
    const db = seeded();
    const { ctx } = withCompany(db);
    const queued: SiteResearchJob[] = [];
    const enqueue = async (data: SiteResearchJob) => {
      queued.push(data);
    };
    expect(await queueCompanyPageResearch(ctx, enqueue, { workspaceId: WORKSPACE })).toBe(1);
    expect(queued).toHaveLength(1);
    expect(queued[0]!.userId).toBe(USER);
    // The run finishes; the hourly sweep and the next connect add nothing.
    db.find("website_research", { id: queued[0]!.researchId })!.status = "done";
    expect(await queueCompanyPageResearch(ctx, enqueue)).toBe(0);
    expect(await queueCompanyPageResearch(ctx, enqueue, { workspaceId: WORKSPACE })).toBe(0);
    expect(queued).toHaveLength(1);
  });

  it("does not queue a run for a page a manual read already covered", async () => {
    const db = seeded();
    db.seed("events", [{ id: "e1", workspace_id: WORKSPACE, name: "site_research.linkedin_read", payload: { slug: "lee-plumbing" } }]);
    const { ctx } = withCompany(db);
    const queued: SiteResearchJob[] = [];
    expect(await queueCompanyPageResearch(ctx, async (d) => void queued.push(d))).toBe(0);
  });

  it("queues again when the company page changes", async () => {
    const db = seeded();
    db.seed("events", [{ id: "e1", workspace_id: WORKSPACE, name: "site_research.linkedin_queued", payload: { slug: "old-name" } }]);
    const { ctx } = withCompany(db);
    expect(await queueCompanyPageResearch(ctx, async () => undefined)).toBe(1);
  });

  it("queues one run from the rep's own profile when no company page was given, or a personal profile in its place", async () => {
    for (const linkedin of [null, "https://www.linkedin.com/in/sam-lee/"]) {
      const db = seeded({ linkedin });
      const { ctx } = withCompany(db);
      expect(await queueCompanyPageResearch(ctx, async () => undefined)).toBe(1);
      const queued = db.rows("events").find((e) => e.name === "site_research.linkedin_queued");
      expect(queued?.payload).toEqual({ slug: "own-profile" });
      // Once: the next hour adds nothing.
      for (const r of db.rows("website_research")) r.status = "done";
      expect(await queueCompanyPageResearch(ctx, async () => undefined)).toBe(0);
    }
  });

  it("reads the company the rep's profile says they work at now, when none was given", async () => {
    const db = seeded({ linkedin: "https://www.linkedin.com/in/sam-lee/" });
    const { ctx, linkedin } = withCompany(db);
    linkedin.ownProfile = {
      ...linkedin.ownProfile!,
      headline: "Owner, Lee Plumbing",
      experience: [
        { title: "Apprentice", company: "Old Co", companyId: "old-1", start: "2010", end: "2014", description: null },
        { title: "Owner", company: "Lee Plumbing", companyId: "co-9", start: "2015", end: null, description: null },
      ],
    };
    linkedin.companies["co-9"] = COMPANY;
    const id = ((await openSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER })) as { id: string }).id;
    await runSiteResearch(ctx, { workspaceId: WORKSPACE, userId: USER, researchId: id }, site().fetcher);
    expect(linkedin.companyReads).toEqual(["co-9"]);
    const pages = db.find("website_research", { id })!.pages as Array<{ url: string; text: string }>;
    expect(pages[0]!.url).toBe("https://www.linkedin.com/company/co-9/");
    expect(pages[1]!.text).toContain("Now: Owner at Lee Plumbing.");
    const read = db.rows("events").find((e) => e.name === "site_research.linkedin_read");
    expect(read?.payload).toEqual({ slug: "co-9", from: "profile" });
  });

  it("leaves a run already going to finish", async () => {
    const db = seeded();
    db.seed("website_research", [{ id: "r0", workspace_id: WORKSPACE, url: "https://leeplumbing.com/", status: "reading", created_at: new Date().toISOString() }]);
    const { ctx } = withCompany(db);
    expect(await queueCompanyPageResearch(ctx, async () => undefined)).toBe(0);
  });

  it("falls back to the address setup kept, before Sage has written a business", async () => {
    const db = seeded({ linkedin: null });
    db.find("workspaces", { id: WORKSPACE })!.onboarding = { source: { linkedinCompanyUrl: "https://www.linkedin.com/company/lee-plumbing" } };
    const { ctx } = withCompany(db);
    expect(await queueCompanyPageResearch(ctx, async () => undefined)).toBe(1);
  });
});

describe("companyPageText", () => {
  it("reads as a short page of the company's own words", () => {
    const text = companyPageText({ name: "Acme", description: "We fix roofs.", industry: null, size: "2-10", website: null, specialties: ["Slate"] });
    expect(text).toBe("Acme on LinkedIn.\nWe fix roofs.\nCompany size: 2-10 employees.\nSpecialties: Slate.");
  });
});
