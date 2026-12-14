import { ClosingCta, SiteFooter, SiteHeader } from "@/components/marketing";
import { GaConsent } from "@/components/ga-consent";
import { GA4_ID, SITE } from "@/lib/site";

/**
 * Every public page wears the same header and footer, and only these pages
 * may carry analytics: GA4 behind its consent banner, when a measurement id is
 * set. The product's own layouts never render it.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {GA4_ID ? <GaConsent id={GA4_ID} host={new URL(SITE.url).hostname} /> : null}
      <SiteHeader />
      <main id="main">{children}</main>
      <ClosingCta />
      <SiteFooter />
    </>
  );
}
