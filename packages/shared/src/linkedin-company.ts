/**
 * The company page identifier in a LinkedIn company address (rule 78).
 *
 * The onboarding form takes the address however it was pasted:
 * `linkedin.com/company/brightwater-dental`, with or without the scheme or
 * `www.`, a country subdomain, a trailing `/about/` or `/posts/`, a query
 * string, or a showcase page (`/showcase/<slug>`). The provider's company read
 * takes the slug, so this is the one place that turns one into the other.
 *
 * Null for anything that is not a company or showcase page on linkedin.com:
 * a personal profile (`/in/...`), a school, a post, another site. A wrong
 * guess here would read somebody else's company into the owner's business,
 * so it refuses rather than guesses. Pure.
 */
export function linkedinCompanySlug(input: string | null | undefined): string | null {
  const trimmed = (input ?? "").trim();
  if (!trimmed) return null;
  // A regex rather than `URL`: this package compiles without the DOM or Node
  // types. Scheme optional and only http(s); no credentials, no port.
  const m = /^(?:(https?):\/\/)?([^/?#\s]+)(\/[^?#]*)?(?:[?#].*)?$/i.exec(trimmed);
  if (!m) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) && !m[1]) return null;
  const host = m[2]!.toLowerCase();
  if (host.includes("@") || host.includes(":")) return null;
  if (host !== "linkedin.com" && !host.endsWith(".linkedin.com")) return null;
  const pathname = m[3] ?? "";
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const kind = parts[0]!.toLowerCase();
  if (kind !== "company" && kind !== "showcase") return null;
  let slug: string;
  try {
    slug = decodeURIComponent(parts[1]!).trim();
  } catch {
    return null;
  }
  if (!slug || slug.length > 200 || /[\s/?#]/.test(slug)) return null;
  return slug;
}

/** The canonical address of a company page, for citing it as a source. Pure. */
export function linkedinCompanyUrl(slug: string): string {
  return `https://www.linkedin.com/company/${encodeURIComponent(slug)}/`;
}

/** Whether an address is a LinkedIn company or showcase page. Pure. */
export function isLinkedinCompanyUrl(input: string | null | undefined): boolean {
  return linkedinCompanySlug(input) !== null;
}
