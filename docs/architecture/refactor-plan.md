# Architecture Refactor Plan — Rheirs

## Status key
- ✅ Done
- 🔲 Open

---

## Completed work

### Phase 1 — Security & Stability
| # | Item | Status |
|---|------|--------|
| C1 | Singleton SSR Supabase client replaced with per-request `createServerClient` | ✅ |
| C1 | Deprecated `@supabase/auth-helpers-nextjs` replaced with `@supabase/ssr` across all routes | ✅ |
| C2 | Storage policies rewritten to enforce `path LIKE 'avatars/{user_id}-%'` ownership | ✅ |
| C2 | Avatar/banner upload paths changed to use `profile.user_id` (not `profile.id`) | ✅ |
| C3 | `create_profile_for_user` RPC hardened: `LOWER(TRIM())`, regex allowlist, `RAISE EXCEPTION`, `SET search_path = public` | ✅ |
| C4 | Cloudinary configured once at module load; API secret never included in error responses | ✅ |
| — | XSS: `sanitizeUrl()` applied to all `href`/`src` attributes that render user-supplied URLs | ✅ |

### Phase 2 — Data Integrity & API Hardening
| # | Item | Status |
|---|------|--------|
| H2 | Triple profile-creation path collapsed to single `POST /api/profile` → RPC | ✅ |
| H6 | Client-side username uniqueness pre-check removed; DB constraint is the authority | ✅ |
| M1 | Zod validation added to all API routes (`/api/profile`, `/api/sections`, `/api/upload/gallery`) | ✅ |
| M2 | Sections ownership verification collapsed from two queries to one JOIN | ✅ |
| H3 | JSONB CHECK constraints added per section type (`items`, `links`, `images` arrays) | ✅ |
| H3 | `sections.type` CHECK constraint added (`IN ('text_list','links','gallery')`) | ✅ |

### Phase 3 — Performance & Caching
| # | Item | Status |
|---|------|--------|
| H4 | `revalidate = 0` → `revalidate = 60` on `/[username]` | ✅ |
| — | `POST /api/revalidate` endpoint added for on-demand ISR after saves | ✅ |
| — | Composite index `(profile_id, position ASC)` added | ✅ |
| — | Partial index on visible sections added | ✅ |
| — | GIN index on `sections.content` added | ✅ |
| M7 | All dependency versions pinned (no `^`) | ✅ |
| L3 | Hardcoded OG URL replaced with `NEXT_PUBLIC_SITE_URL` env var | ✅ |

### Phase 4 — Maintainability
| # | Item | Status |
|---|------|--------|
| H1 | Dashboard split: `useProfile`, `useSections`, `ProfileEditor`, `SectionEditor` | ✅ |
| M8 | Debug `console.log` statements removed | ✅ |
| M9 | `ErrorBoundary` component + `app/global-error.tsx` added | ✅ |
| H7/L1/L2 | Dead code deleted: old empty `components/editor/` dir, `ProfileEmbed.tsx`, `PostStyleGallerySection.tsx`. Editor components were then created at `src/features/profile/components/` and `src/features/sections/components/` as part of the dashboard split above. | ✅ |
| — | `reorder_sections` DB function added (atomic, ownership-verified) | ✅ |
| — | `set_updated_at`, `prevent_username_change`, `enforce_section_limit` triggers added | ✅ |
| — | `public_profiles` view added (profile + visible sections in one query) | ✅ |
| — | CI/CD: `.github/workflows/ci.yml` added (lint → type-check → build on PR) | ✅ |

---

## Open backlog

### High priority

**Generate Supabase TypeScript types**
Run `npx supabase gen types typescript --linked > src/shared/lib/database.types.ts` and thread the generated types through the codebase. This removes all `(supabase as any)` casts in `src/features/profile/hooks/useProfile.ts` and `src/features/sections/hooks/useSections.ts`, and eliminates the remaining `@ts-expect-error` comments.

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase gen types typescript --linked > src/shared/lib/database.types.ts
```

**Wire section drag-and-drop**
The `GripVertical` handle in `SectionEditor` is visual-only. The `reorder_sections` RPC already exists in the DB. Steps:
1. Add `POST /api/sections/reorder` route that calls `supabase.rpc('reorder_sections', { p_profile_id, p_section_ids })`
2. Integrate a drag library (e.g. `@dnd-kit/sortable`) in `src/app/(dashboard)/dashboard/page.tsx`
3. Call the reorder endpoint on drop

### Medium priority

**Rate limiting**
Add to `/api/upload/gallery` (10 uploads/min per user) and `POST /api/profile` (3/hour per IP).
`POST /api/revalidate` already has an in-process rate limit (10/min per user). For the upload and profile creation endpoints, use Upstash Redis + `@upstash/ratelimit` so limits survive across Vercel instances and restarts.

```bash
npm install @upstash/ratelimit @upstash/redis
```

```typescript
// Example pattern for a route handler
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'),
})

const { success } = await ratelimit.limit(user.id)
if (!success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
```

**Structured logging**
Replace `console.error` calls in API routes with a structured logger. Recommended: `pino` + Axiom (Vercel-native).

```bash
npm install pino pino-pretty
```

**Error tracking**
Add Sentry to API routes and the `ErrorBoundary` / `global-error.tsx` components.

```bash
npx @sentry/wizard@latest -i nextjs
```

### Low priority

**`theme` column**
`profiles.theme` exists in the schema but is never read or applied. Either implement theme switching or drop the column to reduce confusion.

**`<meta name="robots">` on profile pages**
Currently all public profiles are indexable. If you want to allow users to set their profile to unlisted, add a `public` boolean to `profiles` and conditionally set `<meta name="robots" content="noindex">`.

---

## Architecture decisions (rationale)

| Decision | Rationale |
|----------|-----------|
| Monorepo (Next.js + API routes) | Correct at this scale. Splitting into a separate API service adds deployment complexity with no benefit until traffic justifies it. |
| ISR `revalidate=60` + on-demand | Profiles can be up to 60s stale for anonymous visitors. The owner always sees fresh data via on-demand revalidation triggered after every save. |
| Cloudinary for gallery | Auto-format, auto-quality, CDN delivery. Supabase Storage lacks image transformation. Keep Cloudinary; the secret is now properly server-side only. |
| Zod server-only | Validation runs only in Route Handlers — zero client bundle impact. |
| `SECURITY DEFINER` RPC for profile creation | Needed to bypass RLS during signup when the user session may not yet be fully established. Mitigated by strict input validation inside the function and `SET search_path = public`. |
| `idx_profiles_username_trgm` trigram index | Pre-built for a future username search / autocomplete feature (`ILIKE '%query%'`). If that feature is never implemented, drop the index — it adds write overhead with no read benefit until a trigram query uses it. |
| `handle_new_user()` trigger — not deployed | Exists as a safety net in the SQL file but the trigger is intentionally not created. Deploying it would reintroduce a second profile-creation path alongside `POST /api/profile → RPC`, which was explicitly collapsed to a single flow. Enable only if you want automatic stub profiles independent of the signup UI. |
