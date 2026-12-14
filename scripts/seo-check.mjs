#!/usr/bin/env node
/**
 * Site-wide SEO checks and the publish gate for the marketing site.
 *
 *   node scripts/seo-check.mjs           source checks, plus rendered checks if a build exists
 *   node scripts/seo-check.mjs --gate    the same, and a missing build is a failure
 *
 * `--gate` runs at the end of `pnpm build` in apps/web (package.json), so a
 * page that breaks an owner rule fails the build and cannot deploy. No network
 * and no dependencies. Exits 1 when any check fails. The rules themselves are
 * written down in docs/seo/RULEBOOK.md; every check here is one of them.
 *
 * Source checks (always):
 *  1. Every path in CONTENT and HUBS (apps/web/src/lib/seo-content.ts) has a
 *     page file. The sitemap, hubs, footer and "Read next" all read the
 *     registry, so a registered path with no page is a 404 linked from
 *     everywhere at once.
 *  2. Titles are 60 characters or fewer and descriptions 155 or fewer, which
 *     is roughly where search results truncate them.
 *  3. Each registry `query` is unique: two pages built around one query
 *     compete with each other.
 *  4. Every literal internal href ("/...") in the marketing pages and the
 *     components points at a route that exists.
 *  5. Every content page has at least two inbound links written into other
 *     page or component files. The registry's "Read next" cards are counted
 *     separately and reported, but do not satisfy the check: a page only
 *     reachable from a generated card list is a page nobody chose to cite.
 *  6. No page renders more than one <h1> of its own (ArticleLayout and
 *     HubLayout already render one).
 *  7. No em dash or en dash in any (marketing) page file, outside comments,
 *     including the \u2014 / &mdash; spellings.
 *  8. Analytics is rendered by the marketing layout and nowhere else (rule 15:
 *     nothing inside the product is measured).
 *
 * Rendered checks (on .next/server/app/*.html, what a crawler receives):
 *  9.  The H1 is the <title> word for word, on every indexable page except
 *      the two legal pages (owner rule).
 *  10. No Sources or References section, no heading that says "sources" or
 *      "sourced", and no "Source" table column (owner rule: citations are
 *      in-sentence links).
 *  11. Every article (each CONTENT page and /linkedin-automation-limits) has
 *      a FAQ and a "Conclusion" H2.
 *  12. No competitor name or competitor domain in the body (<main>), title or
 *      description of any page outside /alternatives and /alternatives/*
 *      (owner decision, 14 Dec 2026).
 *  13. No em or en dash, and no spaced hyphen used as a dash, in the body,
 *      title or description.
 *  14. None of the banned words (BANNED below) in the body, title or
 *      description of any page.
 *  15. An Article's schema dateModified is the sitemap's lastmod for that URL.
 *  16. The Organization logo is the square /logo.png, not the /og card.
 *
 * Warnings (reported, never fail): a deep link "/x#anchor" whose target page
 * has no id="anchor", and dashes in string literals of local modules a
 * marketing page imports (they reach the page just the same).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WEB = join(ROOT, "apps/web");
const SRC = join(WEB, "src");
const APP = join(SRC, "app");
const MARKETING = join(APP, "(marketing)");
const COMPONENTS = join(SRC, "components");
const REGISTRY = join(SRC, "lib/seo-content.ts");

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;
const MIN_INBOUND = 2;

const rel = (file) => relative(ROOT, file);

function walk(dir, filter = () => true) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, filter));
    else if (filter(full)) out.push(full);
  }
  return out.sort();
}

/**
 * Removes // and /* *\/ comments while leaving string contents alone, so a URL
 * inside a string is not mistaken for a comment. ' and " strings end at a
 * newline as well, which limits the damage an apostrophe in JSX text can do.
 */
function stripComments(source) {
  let out = "";
  let i = 0;
  const n = source.length;
  while (i < n) {
    const c = source[i];
    const d = source[i + 1];
    if (c === "/" && d === "/") {
      while (i < n && source[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && d === "*") {
      const end = source.indexOf("*/", i + 2);
      i = end === -1 ? n : end + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < n) {
        if (source[j] === "\\") {
          j += 2;
          continue;
        }
        if (source[j] === c) break;
        if (c !== "`" && source[j] === "\n") break;
        j++;
      }
      out += source.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

/** String literals in already comment-stripped code, with their contents. */
function stringLiterals(code) {
  const out = [];
  const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  let m;
  while ((m = re.exec(code))) out.push(m[1] ?? m[2] ?? m[3] ?? "");
  return out;
}

// ---------------------------------------------------------------- registry

function readRegistry() {
  const text = readFileSync(REGISTRY, "utf8");
  const str = String.raw`"((?:[^"\\]|\\.)*)"`;
  const field = (block, key) => {
    const m = block.match(new RegExp(String.raw`\b${key}:\s*${str}`));
    return m ? JSON.parse(`"${m[1]}"`) : null;
  };
  const contentStart = text.indexOf("export const CONTENT");
  const contentEnd = text.indexOf("] as const;", contentStart);
  const hubsStart = text.indexOf("export const HUBS");
  const hubsEnd = text.indexOf("] as const", hubsStart);
  if (contentStart < 0 || contentEnd < 0 || hubsStart < 0 || hubsEnd < 0) {
    throw new Error(`could not find CONTENT and HUBS in ${rel(REGISTRY)}`);
  }
  const blocks = (body) =>
    body
      .split(/\n\s*\{\s*(?=\n|\s*path:)/)
      .slice(1)
      .map((block) => block.trim());
  const content = blocks(text.slice(contentStart, contentEnd)).map((block) => ({
    path: field(block, "path"),
    kind: field(block, "kind"),
    title: field(block, "title"),
    description: field(block, "description"),
    query: field(block, "query"),
    related: [...(block.match(/related:\s*\[([^\]]*)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]),
  }));
  const hubs = [...text.slice(hubsStart, hubsEnd).matchAll(/\{\s*path:[^\n]*\}/g)].map((m) => ({
    path: field(m[0], "path"),
    kind: field(m[0], "kind"),
    title: field(m[0], "title"),
    description: field(m[0], "description"),
    query: null,
    related: [],
  }));
  return { content, hubs };
}

// ------------------------------------------------------------------ routes

function routeOf(file) {
  const parts = relative(APP, dirname(file))
    .split("/")
    .filter((p) => p && !/^\(.*\)$/.test(p) && !p.startsWith("@"));
  return "/" + parts.join("/");
}

function buildRoutes() {
  const files = walk(APP, (f) => /\/(page\.tsx?|route\.tsx?)$/.test(f));
  const patterns = files.map((file) => {
    const route = routeOf(file);
    const re = route
      .split("/")
      .map((seg) => {
        if (/^\[\[?\.\.\./.test(seg)) return ".*";
        if (/^\[.*\]$/.test(seg)) return "[^/]+";
        return seg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("/");
    return { route, file, re: new RegExp(`^${re === "" ? "/" : re}/?$`) };
  });
  // Metadata routes Next generates from special files.
  const extra = [];
  if (existsSync(join(APP, "robots.ts"))) extra.push("/robots.txt");
  if (existsSync(join(APP, "sitemap.ts"))) extra.push("/sitemap.xml");
  if (existsSync(join(APP, "icon.tsx"))) extra.push("/icon");
  for (const f of walk(join(WEB, "public"))) extra.push("/" + relative(join(WEB, "public"), f));
  for (const route of extra) patterns.push({ route, file: null, re: new RegExp(`^${route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) });
  return patterns;
}

function routeExists(routes, path) {
  return routes.find((r) => r.re.test(path)) ?? null;
}

// ------------------------------------------------------------------- hrefs

/**
 * Literal internal hrefs in a file: href="/x", href={"/x"}, href={`/x`},
 * href={`${SITE.app}/x`} and object keys href: "/x". Expressions such as
 * href={card.path} are not literal and are skipped.
 */
function hrefsIn(code) {
  const out = [];
  const re = /\bhref(?:=\{?|:\s*)(["'`])((?:\$\{SITE\.(?:app|url)\})?\/[^"'`\s]*)\1?/g;
  let m;
  while ((m = re.exec(code))) {
    let raw = m[2].replace(/^\$\{SITE\.(?:app|url)\}/, "");
    if (raw.startsWith("//")) continue; // protocol-relative: external
    // A template placeholder stands for one dynamic segment.
    raw = raw.replace(/\$\{[^}]*\}/g, "x");
    const [pathAndQuery, hash = null] = raw.split("#");
    const path = pathAndQuery.split("?")[0] || "/";
    out.push({ raw: m[2], path: path.length > 1 ? path.replace(/\/$/, "") : path, hash });
  }
  return out;
}

// -------------------------------------------------------------------- main

const failures = [];
const warnings = [];
const passed = [];
function check(name, problems) {
  if (problems.length) failures.push({ name, problems });
  else passed.push(name);
}

const { content, hubs } = readRegistry();
const registered = [...content, ...hubs];
const pageFile = (path) => join(MARKETING, path === "/" ? "" : path, "page.tsx");
const routes = buildRoutes();

const marketingFiles = walk(MARKETING, (f) => /\.(tsx?|mdx?)$/.test(f));
const componentFiles = walk(COMPONENTS, (f) => /\.tsx?$/.test(f));
const scanned = [...marketingFiles, ...componentFiles];
const code = new Map(scanned.map((f) => [f, stripComments(readFileSync(f, "utf8"))]));

// 1. Every registered path has a page file.
check(
  "every CONTENT and HUBS path has a page file",
  registered.filter((p) => !existsSync(pageFile(p.path))).map((p) => `${p.path}: no ${rel(pageFile(p.path))}`),
);

// 2. Title and description lengths.
check(
  `titles <= ${TITLE_MAX} characters`,
  registered.filter((p) => !p.title || p.title.length > TITLE_MAX).map((p) => `${p.path}: ${p.title?.length ?? "missing"} chars "${p.title}"`),
);
check(
  `descriptions <= ${DESCRIPTION_MAX} characters`,
  registered
    .filter((p) => !p.description || p.description.length > DESCRIPTION_MAX)
    .map((p) => `${p.path}: ${p.description?.length ?? "missing"} chars`),
);

// 3. Unique queries.
{
  const seen = new Map();
  const problems = [];
  for (const p of content) {
    if (!p.query) {
      problems.push(`${p.path}: no query`);
      continue;
    }
    const key = p.query.trim().toLowerCase();
    if (seen.has(key)) problems.push(`"${p.query}" is the query of both ${seen.get(key)} and ${p.path}`);
    else seen.set(key, p.path);
  }
  check("each registry query is unique", problems);
}

// 4. Internal hrefs resolve to routes.
{
  const problems = [];
  for (const [file, src] of code) {
    for (const href of hrefsIn(src)) {
      const target = routeExists(routes, href.path);
      if (!target) {
        problems.push(`${rel(file)}: ${href.raw} -> no such route`);
        continue;
      }
      if (href.hash && target.file && /\/page\.tsx?$/.test(target.file) && !target.route.includes("[")) {
        // The id may be written in the page or in a component it renders.
        const idRe = new RegExp(String.raw`\bid=\{?["'\`]${href.hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`);
        const anchored = idRe.test(readFileSync(target.file, "utf8")) || componentFiles.some((f) => idRe.test(code.get(f)));
        if (!anchored) warnings.push(`${rel(file)}: ${href.raw} -> ${rel(target.file)} has no id="${href.hash}"`);
      }
    }
  }
  check("every internal href points at an existing route", problems);
}

// 5. Inbound links.
{
  const inbound = new Map(content.map((p) => [p.path, new Set()]));
  const relatedIn = new Map(content.map((p) => [p.path, 0]));
  for (const [file, src] of code) {
    for (const href of hrefsIn(src)) {
      const set = inbound.get(href.path);
      if (set && pageFile(href.path) !== file) set.add(rel(file));
    }
  }
  for (const p of registered) for (const r of p.related) if (relatedIn.has(r) && r !== p.path) relatedIn.set(r, relatedIn.get(r) + 1);
  const problems = [];
  for (const p of content) {
    const n = inbound.get(p.path).size;
    if (n < MIN_INBOUND) problems.push(`${p.path}: ${n} linking file(s) [${[...inbound.get(p.path)].join(", ")}] (+${relatedIn.get(p.path)} "Read next" cards)`);
  }
  check(`every content page has >= ${MIN_INBOUND} inbound links from other files`, problems);
  globalThis.__inbound = { inbound, relatedIn };
}

// 6. One <h1> per page.
{
  const problems = [];
  for (const file of marketingFiles.filter((f) => /\/page\.tsx$/.test(f))) {
    const src = code.get(file);
    const own = (src.match(/<h1[\s>]/g) ?? []).length;
    const fromLayout = /<(ArticleLayout|HubLayout)\b/.test(src) ? 1 : 0;
    if (own + fromLayout > 1) problems.push(`${rel(file)}: ${own} own <h1> + ${fromLayout} from the layout`);
  }
  check("no page has more than one <h1>", problems);
}

// 7. Dashes.
const DASH = /[\u2013\u2014]|\\u201[34]|&[mn]dash;|&#821[12];|&#x201[34];/i;
{
  const problems = [];
  for (const file of marketingFiles) {
    // The characters themselves anywhere outside a comment; the escaped
    // spellings only inside a string literal, since a regex that strips
    // dashes from imported text (/[\u2013\u2014]/) is code, not content.
    const src = code.get(file);
    for (const line of src.split("\n")) {
      if (/[\u2013\u2014]/.test(line)) problems.push(`${rel(file)}: ${line.trim().slice(0, 100)}`);
    }
    for (const s of stringLiterals(src)) {
      if (!/[\u2013\u2014]/.test(s) && DASH.test(s)) problems.push(`${rel(file)}: "${s.slice(0, 100)}"`);
    }
  }
  check("no em or en dash in any (marketing) page file", problems);

  // Warning: local modules a marketing page imports, string literals only.
  const imported = new Set();
  for (const file of marketingFiles) {
    for (const m of code.get(file).matchAll(/from\s+["']@\/((?:lib|components)\/[^"']+)["']/g)) imported.add(m[1]);
  }
  for (const mod of [...imported].sort()) {
    const base = join(SRC, mod);
    const file = [".ts", ".tsx", "/index.ts", "/index.tsx"].map((ext) => base + ext).find(existsSync);
    if (!file) continue;
    const hits = stringLiterals(stripComments(readFileSync(file, "utf8"))).filter((s) => DASH.test(s));
    for (const hit of hits) warnings.push(`${rel(file)} (imported by a marketing page; reaches it only if that export is rendered): "${hit.slice(0, 80)}"`);
  }
}

// 8. Analytics only from the marketing layout.
{
  const problems = [];
  const all = walk(SRC, (f) => /\.(tsx?|jsx?)$/.test(f));
  for (const file of all) {
    if (file === join(COMPONENTS, "ga-consent.tsx")) continue;
    const src = stripComments(readFileSync(file, "utf8"));
    const renders = /<GaConsent\b/.test(src) || /ga-consent\.js|googletagmanager\.com/.test(src);
    if (renders && file !== join(MARKETING, "layout.tsx")) problems.push(`${rel(file)} renders analytics`);
  }
  check("analytics is rendered by the marketing layout only", problems);
}

// ---------------------------------------------------------------- rendered

/** Where Next writes a prerendered page. */
const BUILT = join(WEB, ".next/server/app");
const htmlFile = (path) => join(BUILT, path === "/" ? "index.html" : `${path}.html`);
const GATE = process.argv.includes("--gate");

/** The core pages from apps/web/src/lib/site.ts PAGES. */
const corePaths = [...readFileSync(join(SRC, "lib/site.ts"), "utf8").matchAll(/\{\s*path:\s*"([^"]+)",\s*changeFrequency/g)].map((m) => m[1]);
const LEGAL = new Set(["/privacy", "/terms"]);
const ARTICLES = new Set([...content.map((p) => p.path), "/linkedin-automation-limits"]);
const indexable = [...new Set([...corePaths, ...hubs.map((h) => h.path), ...content.map((p) => p.path)])];

/**
 * Owner's banned words (docs/seo/RULEBOOK.md, "Writing"). Whole words, any case.
 * "seamless" is allowed only as part of the company name Seamless.AI, which
 * can itself appear only on the /alternatives pages.
 */
const BANNED = [
  /\bhonest(?:ly|y)?\b/i,
  /\b(?:un)?verified\b/i,
  /\bsources (?:say|said|agree|disagree)\b/i,
  /\bseamless(?:ly)?\b(?!\.ai)/i,
  /\bunlock(?:s|ed|ing)?\b/i,
  /\bdive in(?:to)?\b/i,
  /\bdeep dive\b/i,
  /\bultimate\b/i,
  /\bgame[ -]?changer\b/i,
  /\blook no further\b/i,
  /\bin today['’]s (?:world|fast)/i,
  /\bunleash(?:es|ed|ing)?\b/i,
  /\bcomplete guide\b/i,
  /\bin conclusion\b/i,
  /\bwe tested\b/i,
  /\bdelve(?:s|d)?\b/i,
];

/**
 * Competitors, by name and by domain. Names are matched case-sensitively as
 * written by the vendor, so an ordinary word ("valley", "clay", "artisan
 * bakery") is not mistaken for one. Allowed only under /alternatives.
 */
const COMPETITOR_NAMES = [
  "HeyReach", "Expandi", "Waalaxy", "Dripify", "PhantomBuster", "Phantombuster", "Linked Helper",
  "Dux-Soup", "Botdog", "La Growth Machine", "Skylead", "lemlist", "Lemlist", "Salesloft", "Outreach.io",
  "Apollo", "Seamless.AI", "Seamless.ai", "ZoomInfo", "Lusha", "Kaspr", "Artisan", "11x", "AiSDR",
  "Amplemarket", "Reply.io", "Jason AI", "Salesforge", "Agent Frank", "Clay", "Meet Alfred", "Zopto",
  "Octopus CRM", "Taplio", "Snov.io", "SalesRobot", "Smartlead", "Persana", "Zeliq", "Northlight", "Wonda",
  "Salesmotion", "Overloop", "Derrick", "Landbase", "Cleverly", "Valley",
];
const COMPETITOR_NAME_RE = new RegExp(
  String.raw`(?<![A-Za-z0-9])(?<!Silicon )(${COMPETITOR_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![A-Za-z0-9])`,
);
const COMPETITOR_DOMAINS = [
  "heyreach.io", "expandi.io", "waalaxy.com", "dripify.com", "dripify.io", "phantombuster.com", "linkedhelper.com",
  "dux-soup.com", "botdog.co", "lagrowthmachine.com", "skylead.io", "lemlist.com", "salesloft.com", "outreach.io",
  "apollo.io", "seamless.ai", "zoominfo.com", "lusha.com", "kaspr.io", "artisan.co", "11x.ai", "aisdr.com",
  "amplemarket.com", "reply.io", "salesforge.ai", "clay.com", "joinvalley.co", "meetalfred.com", "zopto.com",
  "octopuscrm.io", "taplio.com", "snov.io", "salesrobot.co", "instantly.ai", "smartlead.ai", "northlight.ai",
  "wonda.sh", "salesmotion.io", "usecarly.com", "overloop.com", "cleverly.co", "landbase.com",
];
const isAlternatives = (path) => path === "/alternatives" || path.startsWith("/alternatives/");

function decode(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
const textOf = (html) =>
  decode(
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
/** Inline text of one element: tags dropped without inserting spaces. */
const inlineText = (html) =>
  decode(html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

const rendered = new Map();
for (const path of indexable) {
  const file = htmlFile(path);
  if (existsSync(file)) rendered.set(path, readFileSync(file, "utf8"));
}

if (rendered.size === 0) {
  if (GATE) check("rendered pages exist (run next build first)", [`no prerendered HTML in ${rel(BUILT)}`]);
  else warnings.push(`rendered checks skipped: no build in ${rel(BUILT)} (run pnpm --filter @le/web build)`);
} else {
  check(
    "every indexable page is prerendered",
    indexable.filter((p) => !rendered.has(p)).map((p) => `${p}: no ${rel(htmlFile(p))}`),
  );

  const parts = (path) => {
    const html = rendered.get(path);
    const title = decode(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").trim();
    const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
    const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/)?.[1] ?? "";
    return { html, title, description, main, body: textOf(main) };
  };

  // 9. H1 = title.
  {
    const problems = [];
    for (const path of rendered.keys()) {
      if (LEGAL.has(path)) continue;
      const { html, title } = parts(path);
      const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => inlineText(m[1]));
      if (h1s.length !== 1) problems.push(`${path}: ${h1s.length} <h1>`);
      else if (h1s[0] !== title) problems.push(`${path}: H1 "${h1s[0]}" != title "${title}"`);
    }
    check("H1 is the title word for word", problems);
  }

  // 10. No Sources section or Source column.
  {
    const problems = [];
    for (const path of rendered.keys()) {
      const { main } = parts(path);
      for (const m of main.matchAll(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)) {
        const heading = inlineText(m[2]);
        if (/\b(sources?|sourced|references?|bibliography|citations?)\b/i.test(heading)) problems.push(`${path}: heading "${heading}"`);
      }
      for (const m of main.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)) {
        const cell = inlineText(m[1]);
        if (/^(sources?|references?|whose)\b/i.test(cell)) problems.push(`${path}: table column "${cell}"`);
      }
    }
    check("no Sources section, sources heading or Source column", problems);
  }

  // 11. FAQ + Conclusion on articles.
  {
    const problems = [];
    for (const path of ARTICLES) {
      if (!rendered.has(path)) continue;
      const { main, html } = parts(path);
      const h2s = [...main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => inlineText(m[1]));
      if (!h2s.includes("Conclusion")) problems.push(`${path}: no "Conclusion" H2`);
      if (!/"@type":"FAQPage"/.test(html)) problems.push(`${path}: no FAQ`);
    }
    check("every article has a FAQ and a Conclusion", problems);
  }

  // 12. Competitors only on /alternatives.
  {
    const problems = [];
    for (const path of rendered.keys()) {
      if (isAlternatives(path)) continue;
      const { main, body, title, description } = parts(path);
      for (const [where, text] of [["title", title], ["description", description], ["body", body]]) {
        const hit = text.match(COMPETITOR_NAME_RE);
        if (hit) {
          const at = text.indexOf(hit[0]);
          problems.push(`${path}: ${where} names "${hit[0]}" ("...${text.slice(Math.max(0, at - 40), at + 40)}...")`);
        }
      }
      for (const m of main.matchAll(/href="https?:\/\/([^/"]+)/g)) {
        const host = m[1].toLowerCase().replace(/^www\./, "");
        const domain = COMPETITOR_DOMAINS.find((d) => host === d || host.endsWith(`.${d}`));
        if (domain) problems.push(`${path}: links to ${domain}`);
      }
    }
    check("no competitor names or domains outside /alternatives", problems);
  }

  // 13. Dashes in what is rendered.
  {
    const problems = [];
    for (const path of rendered.keys()) {
      const { body, title, description } = parts(path);
      for (const [where, text] of [["title", title], ["description", description], ["body", body]]) {
        const hit = text.match(/.{0,40}(?:[–—]|\s-\s).{0,40}/);
        if (hit) problems.push(`${path}: ${where} "${hit[0]}"`);
      }
    }
    check("no dashes as punctuation in rendered pages", problems);
  }

  // 14. Banned words.
  {
    const problems = [];
    for (const path of rendered.keys()) {
      const { body, title, description } = parts(path);
      for (const [where, text] of [["title", title], ["description", description], ["body", body]]) {
        for (const re of BANNED) {
          const hit = text.match(re);
          if (hit) {
            const at = text.indexOf(hit[0]);
            problems.push(`${path}: ${where} "${hit[0]}" ("...${text.slice(Math.max(0, at - 40), at + 40)}...")`);
          }
        }
      }
    }
    check("no banned words in rendered pages", problems);
  }

  // 15. Schema dateModified = sitemap lastmod.
  {
    const problems = [];
    const sitemapFile = [join(BUILT, "sitemap.xml.body"), join(BUILT, "sitemap.xml")].find(existsSync);
    if (!sitemapFile) problems.push(`no built sitemap in ${rel(BUILT)}`);
    else {
      const sitemap = readFileSync(sitemapFile, "utf8");
      const lastmod = new Map(
        [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)]
          .map((m) => [m[1].match(/<loc>([^<]+)<\/loc>/)?.[1], m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]])
          .filter(([loc, mod]) => loc && mod)
          .map(([loc, mod]) => [new URL(loc).pathname || "/", mod.slice(0, 10)]),
      );
      for (const [path, html] of rendered) {
        for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
          let data;
          try {
            data = JSON.parse(m[1]);
          } catch {
            problems.push(`${path}: JSON-LD does not parse`);
            continue;
          }
          if (data["@type"] !== "Article") continue;
          const mod = String(data.dateModified ?? "").slice(0, 10);
          const want = lastmod.get(path);
          if (!want) problems.push(`${path}: not in the sitemap`);
          else if (mod !== want) problems.push(`${path}: schema dateModified ${mod || "missing"} != sitemap ${want}`);
        }
      }
    }
    check("Article dateModified matches the sitemap", problems);
  }

  // 16. Square Organization logo.
  {
    const problems = [];
    const html = rendered.get("/") ?? [...rendered.values()][0];
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data = JSON.parse(m[1]);
      if (data["@type"] !== "Organization") continue;
      const logo = typeof data.logo === "string" ? data.logo : data.logo?.url;
      if (!logo || !/\/logo\.png$/.test(logo)) problems.push(`Organization logo is ${logo ?? "missing"}, not /logo.png`);
    }
    if (!existsSync(join(SRC, "app/logo.png/route.tsx"))) problems.push("no app/logo.png/route.tsx");
    check("Organization logo is the square /logo.png", problems);
  }
}

// ------------------------------------------------------------------ report

const words = (() => {
  // From the build output when there is one: the article body as rendered.
  const out = [];
  for (const p of content) {
    const html = join(WEB, ".next/server/app", `${p.path}.html`);
    if (!existsSync(html)) return null;
    const doc = readFileSync(html, "utf8");
    const article = doc.match(/<article[\s\S]*?<\/article>/)?.[0] ?? doc;
    const text = article
      .replace(/<script[\s\S]*?<\/script>/g, " ")
      .replace(/<style[\s\S]*?<\/style>/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&[a-z#0-9]+;/gi, " ");
    out.push({ path: p.path, words: (text.match(/[A-Za-z0-9][A-Za-z0-9'’.,%$/-]*/g) ?? []).length });
  }
  return out;
})();

console.log(`SEO check: ${content.length} content pages + ${hubs.length} hubs registered, ${scanned.length} files scanned`);
for (const name of passed) console.log(`  PASS  ${name}`);
for (const { name, problems } of failures) {
  console.log(`  FAIL  ${name} (${problems.length})`);
  for (const p of problems) console.log(`          ${p}`);
}
if (warnings.length) {
  console.log(`  WARN  ${warnings.length} warning(s)`);
  for (const w of warnings) console.log(`          ${w}`);
}
if (words) {
  const total = words.reduce((s, w) => s + w.words, 0);
  console.log(`  INFO  ${total} words across ${words.length} content pages (rendered <article>, from .next)`);
  if (process.argv.includes("--words")) for (const w of words) console.log(`          ${String(w.words).padStart(5)}  ${w.path}`);
} else {
  console.log("  INFO  word counts need a build (.next/server/app/*.html)");
}
if (process.argv.includes("--inbound")) {
  const { inbound, relatedIn } = globalThis.__inbound;
  for (const p of content) console.log(`          ${String(inbound.get(p.path).size).padStart(3)} files, ${relatedIn.get(p.path)} cards  ${p.path}`);
}
console.log(`${passed.length} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
