import { describe, expect, it } from "vitest";
import { isLinkedinCompanyUrl, linkedinCompanySlug, linkedinCompanyUrl } from "../src/linkedin-company.js";

describe("linkedinCompanySlug (rule 78)", () => {
  it.each([
    ["linkedin.com/company/brightwater-dental", "brightwater-dental"],
    ["https://www.linkedin.com/company/brightwater-dental/", "brightwater-dental"],
    ["http://linkedin.com/company/brightwater-dental/about/", "brightwater-dental"],
    ["https://uk.linkedin.com/company/brightwater-dental/posts/?feedView=all", "brightwater-dental"],
    ["www.linkedin.com/company/12345678", "12345678"],
    ["https://www.linkedin.com/showcase/nora-sdr/", "nora-sdr"],
    ["  LINKEDIN.COM/Company/Acme  ", "Acme"],
    ["https://www.linkedin.com/company/caf%C3%A9-co/", "café-co"],
  ])("%s -> %s", (input, slug) => {
    expect(linkedinCompanySlug(input)).toBe(slug);
  });

  it.each([
    [""],
    [null],
    [undefined],
    ["brightwaterdental.com"],
    ["https://www.linkedin.com/in/jane-doe/"],
    ["https://www.linkedin.com/school/mit/"],
    ["https://www.linkedin.com/company/"],
    ["https://linkedin.com.evil.example/company/acme"],
    ["https://notlinkedin.com/company/acme"],
    ["ftp://linkedin.com/company/acme"],
    ["https://www.linkedin.com/feed/"],
  ])("refuses %s", (input) => {
    expect(linkedinCompanySlug(input as string | null | undefined)).toBeNull();
    expect(isLinkedinCompanyUrl(input as string | null | undefined)).toBe(false);
  });

  it("builds the address it cites", () => {
    expect(linkedinCompanyUrl("brightwater-dental")).toBe("https://www.linkedin.com/company/brightwater-dental/");
  });
});
