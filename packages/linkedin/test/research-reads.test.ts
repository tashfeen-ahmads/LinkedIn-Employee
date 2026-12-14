import { describe, expect, it } from "vitest";
import { UnipileProvider } from "../src/unipile.js";

/*
 * Rule 74: the reads research needs — a profile with its experience, the
 * rep's own profile, a company page — and the addresses they are asked at.
 */

function provider(answers: Record<string, unknown>) {
  const asked: string[] = [];
  const p = new UnipileProvider({
    dsn: "https://api.test",
    accessToken: "t",
    fetchImpl: (async (url: string) => {
      asked.push(String(url));
      const path = new URL(String(url)).pathname;
      const body = answers[path];
      if (body === undefined) return new Response("not found", { status: 404 });
      return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch,
  });
  return { p, asked };
}

describe("research reads", () => {
  it("asks for the profile's experience and about, and maps them", async () => {
    const { p, asked } = provider({
      "/api/v1/users/ACo1": {
        provider_id: "ACo1",
        public_identifier: "jane-lee",
        first_name: "Jane",
        last_name: "Lee",
        headline: "Owner at Lee RV",
        summary: "Twenty years selling RVs in Ohio.",
        work_experience: [{ position: "Owner", company: "Lee RV", company_id: "123", start: "2015", description: "Runs the lot." }],
      },
    });
    const details = await p.getProfileDetails({ accountId: "acc", providerId: "ACo1" });
    expect(asked[0]).toContain("linkedin_sections=experience");
    expect(asked[0]).toContain("account_id=acc");
    expect(details.about).toBe("Twenty years selling RVs in Ohio.");
    expect(details.experience[0]).toMatchObject({ title: "Owner", company: "Lee RV", companyId: "123" });
  });

  it("reads the rep's own profile from users/me and then in full", async () => {
    const { p, asked } = provider({
      "/api/v1/users/me": { provider_id: "ME1", public_identifier: "rep", first_name: "Sam", last_name: "Rep" },
      "/api/v1/users/ME1": { headline: "Founder, Lee Plumbing", summary: "I fix pipes." },
    });
    const own = await p.getOwnProfile({ accountId: "acc" });
    expect(asked[0]).toContain("/api/v1/users/me");
    expect(own).toMatchObject({ providerId: "ME1", headline: "Founder, Lee Plumbing", about: "I fix pipes." });
  });

  it("reads a company page", async () => {
    const { p } = provider({
      "/api/v1/linkedin/company/123": {
        id: "123",
        name: "Lee RV",
        description: "RV dealer in Columbus.",
        industry: ["Retail"],
        employee_count_range: { from: 11, to: 50 },
        website: "https://leerv.com",
      },
    });
    const company = await p.getCompany({ accountId: "acc", identifier: "123" });
    expect(company).toMatchObject({ name: "Lee RV", industry: "Retail", size: "11-50", website: "https://leerv.com" });
  });
});
