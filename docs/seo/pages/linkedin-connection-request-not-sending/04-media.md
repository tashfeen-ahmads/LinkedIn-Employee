# 04 Media

- Feature image: registry-driven `/og/article/guides/linkedin-connection-request-not-sending`, prerendered PNG 1200x630, renders title + Reese byline (checked from `.next/server/app/og/article/...body`). Real WebP featured images remain the site-wide next step (RULEBOOK media note).
- Own figure: `Gc1RequestFlow` (`apps/web/src/components/seo/gc1-request-flow.tsx`), HTML figure (text wraps on phones, readable to screen readers), `aria-label` "Flow chart: three questions that lead from a connection request that will not send to its cause and its fix" (as alt), figcaption. Styles `.gc1-flow*` in globals.css, tokens only.
- No screenshots, stock, AI images, faces or logos.
