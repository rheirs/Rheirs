# 2026-12-07: Landing page rewrite

Implements the "Rheirs Landing Page Plan".

## Quick fixes
- **Title:** the home page uses an absolute title, so the `%s | Rheirs` template no longer doubles the brand. Canonical URL added.
- **Site URL:** `src/shared/lib/site-url.ts` is the single source. Order: `NEXT_PUBLIC_SITE_URL`, then Vercel's production domain, then `https://rheirs.app`. Used by the layout, sitemap, robots, profile and room pages, and the RSS feed. Set `NEXT_PUBLIC_SITE_URL` in production once the domain is confirmed.
- **Header:** the "Loading..." text while auth loads is replaced by an empty placeholder of the same size.
- **AuthRedirect:** no longer covers the page with a full-screen spinner while it checks the session (it hid the hero until JavaScript ran and delayed LCP). Logged-in visitors may see the landing page briefly before the redirect, which now uses `router.replace`.

## Rewrite
- Term: **room**. Headline: "One profile for everything you make." All landing copy, the site title and the description live in `src/shared/constants/site-copy.ts`.
- Structure: hero with interactive demo, three value points, how it works, FAQ (native `details`), closing call to action, footer with Terms and Privacy (`/terms#privacy`).
- Demo (`src/app/(public)/_landing/RoomDemo.tsx`): sample profile; switch rooms public/private, reorder by drag (mouse and touch) or arrow keys, open a room, preview as a visitor. No images or animation library; respects reduced motion; changes are announced to screen readers.
- Removed: the comparison table, "Recently listed profiles" and `HomePageClient.tsx`.
- The page is fully static: no database query and no real profiles, so no NSFW content can appear on it. A featured-profiles section was considered and dropped; the demo shows what a profile looks like and "Browse profiles" links to real ones.

## Not done
- Dashboard and delete-account text still say "Section" / "collections". Rename when the term is confirmed.
- Analytics (tool undecided).
- Verify with `npm run build` and a mobile Lighthouse run (target: performance 90+, LCP under 2.5 s).
