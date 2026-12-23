# System Architecture Map — Rheirs

## High-Level Overview

Rheirs is a **Next.js 14 App Router** monolith deployed on Vercel. Supabase provides PostgreSQL, Auth, and Storage. Cloudinary handles gallery image delivery via CDN.

```
┌──────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                          │
│                                                                  │
│   Landing Page   Login/Signup   Dashboard      Public Profile    │
│      (Static)       (CSR)         (CSR)         (ISR, 60s)       │
└─────────────────────────┬────────────────────────────────────────┘
                          │  HTTPS
┌─────────────────────────▼────────────────────────────────────────┐
│                    VERCEL EDGE / CDN                             │
│              Next.js 14 App Router (Node.js runtime)            │
│                                                                  │
│  ┌──────────────┐  ┌───────────────────┐  ┌───────────────────┐ │
│  │  App Pages   │  │    API Routes     │  │  Auth Callback    │ │
│  │              │  │                   │  │                   │ │
│  │ /            │  │ /api/profile      │  │ /auth/callback    │ │
│  │ /login       │  │ /api/sections     │  │ (PKCE exchange)   │ │
│  │ /signup      │  │ /api/upload/      │  └───────────────────┘ │
│  │ /dashboard   │  │   gallery         │                        │
│  │ /[username]  │  │ /api/revalidate   │                        │
│  └──────────────┘  └────────┬──────────┘                        │
└───────────────────────────┬─┴──────────────────────────────────-─┘
                            │
          ┌─────────────────┼──────────────────┐
          │                 │                  │
┌─────────▼───────┐  ┌──────▼──────┐  ┌───────▼────────┐
│  SUPABASE       │  │  SUPABASE   │  │  CLOUDINARY    │
│  PostgreSQL     │  │  Storage    │  │  CDN           │
│                 │  │             │  │                │
│  profiles       │  │  Profiles/  │  │  roomlet/      │
│  sections       │  │  avatars/   │  │  {userId}/     │
│                 │  │  banners/   │  │  gallery/      │
│  RLS + triggers │  │             │  │  (auto CDN)    │
│  Auth schema    │  └─────────────┘  └────────────────┘
└─────────────────┘
```

---

## Pages

| Route | Rendering | Auth | Responsibility |
|-------|-----------|------|----------------|
| `/` | Static (SSG) | No | Marketing landing page |
| `/login` | Client (`force-dynamic`) | No | Email/password sign-in |
| `/signup` | Client | No | Registration + profile creation |
| `/dashboard` | Client | Yes | Profile editor + section manager |
| `/[username]` | ISR (`revalidate=60`) | No | Public profile viewer |
| `/auth/callback` | Server (Route Handler) | No | PKCE code exchange |

---

## API Routes

```
/api/profile
  GET    → Fetch current user's profile
  POST   → Create profile via create_profile_for_user RPC
  PATCH  → Update display_name, bio, avatar_url, banner_url, theme

/api/sections
  GET    → Fetch visible sections for a profile_id (public)
  POST   → Create section (auth + ownership check)
  PATCH  → Update section title/content/visibility (auth + ownership check)
  DELETE → Delete section (auth + ownership check)

/api/upload/gallery
  POST   → Validate ownership → upload to Cloudinary → return secure_url

/api/revalidate
  POST   → Verify ownership → revalidatePath(/{username})

/auth/callback
  GET    → Exchange PKCE code for session → redirect /dashboard
```

All write routes use **Zod** for request body validation. Ownership is verified with a single JOIN query (no double round-trips).

---

## Component Tree

```
src/app/layout.tsx
├── ToastProvider              src/shared/components/Toast.tsx
├── Navbar                     src/shared/components/Navbar.tsx
│
├── (public)/page.tsx          Static marketing page
│
├── (public)/login/page.tsx
│   └── LoginErrorHandler      src/shared/components/LoginErrorHandler.tsx
│
├── (public)/signup/page.tsx   Single-path: auth → POST /api/profile
│
├── (dashboard)/dashboard/page.tsx
│   ├── useProfile()           src/features/profile/hooks/useProfile.ts
│   ├── useSections()          src/features/sections/hooks/useSections.ts
│   ├── ProfileEditor          src/features/profile/components/ProfileEditor.tsx
│   └── SectionEditor          src/features/sections/components/SectionEditor.tsx
│
├── (public)/[username]/page.tsx
│   └── ProfileCard            src/features/profile/components/ProfileCard.tsx
│       ├── TextListSection    src/features/sections/components/TextListSection.tsx
│       ├── LinksSection       src/features/sections/components/LinksSection.tsx
│       └── GallerySection     src/features/sections/components/GallerySection.tsx
│
└── global-error.tsx           Next.js root error boundary
```

---

## Data Flows

### Signup
```
SignupPage
  1. supabase.auth.signUp(email, password)
  2. POST /api/profile  { username, display_name, user_id }
       └─► create_profile_for_user RPC (SECURITY DEFINER, sanitised)
  3. Redirect /dashboard  OR  "check your email"
```

### Dashboard load
```
DashboardPage → useProfile()
  1. supabase.auth.getUser()  →  redirect /login if none
  2. SELECT profiles WHERE user_id = ?
       └─► if PGRST116: POST /api/profile (auto-create stub)
  3. SELECT sections WHERE profile_id = ? ORDER BY position
```

### Section save
```
useSections.saveSectionWithContent()
  └─► supabase.from('sections').update({...}).eq('id', id)
        RLS enforces auth.uid() = profile.user_id
  └─► POST /api/revalidate  { username }  (triggers ISR)
```

### Public profile load
```
/[username] Server Component  (ISR, revalidate=60)
  1. SELECT profiles WHERE username = ?
  2. SELECT sections WHERE profile_id = ? AND visible = true ORDER BY position
  └─► Render ProfileCard
```

### Gallery upload
```
useSections.uploadGalleryImage()
  └─► POST /api/upload/gallery  (FormData: file + sectionId)
        1. supabase.auth.getUser()
        2. SELECT sections JOIN profiles WHERE id = sectionId  (single JOIN)
        3. Validate file type + size
        4. cloudinary.uploader.upload_stream(buffer)
        5. Return { url: secure_url, publicId }
```

---

## Database Schema

```
auth.users  (Supabase managed)
  └── id UUID PK

profiles
  ├── id            UUID PK
  ├── user_id       UUID FK → auth.users(id) ON DELETE CASCADE  UNIQUE
  ├── username      TEXT UNIQUE NOT NULL
  │                 CHECK (username ~ '^[a-z0-9_]{3,30}$')
  ├── display_name  TEXT  CHECK (char_length <= 100)
  ├── bio           TEXT  CHECK (char_length <= 500)
  ├── avatar_url    TEXT  CHECK (starts with http/https)
  ├── banner_url    TEXT  CHECK (starts with http/https)
  ├── theme         TEXT DEFAULT 'default'
  ├── created_at    TIMESTAMPTZ
  └── updated_at    TIMESTAMPTZ  (auto-updated by trigger)

sections
  ├── id          UUID PK
  ├── profile_id  UUID FK → profiles(id) ON DELETE CASCADE
  ├── title       TEXT NOT NULL  CHECK (1–100 chars)
  ├── type        TEXT NOT NULL  CHECK (IN ('text_list','links','gallery'))
  ├── content     JSONB NOT NULL
  │               CHECK shape per type:
  │               text_list → { items: array }
  │               links     → { links: array }
  │               gallery   → { images: array }
  ├── position    INTEGER NOT NULL  CHECK (>= 0)
  ├── visible     BOOLEAN DEFAULT true
  ├── created_at  TIMESTAMPTZ
  └── updated_at  TIMESTAMPTZ  (auto-updated by trigger)

storage.objects  (Supabase managed)
  └── bucket: 'Profiles'
        avatars/{user_id}-avatar.{ext}   ← RLS: path must match auth.uid()
        banners/{user_id}-banner.{ext}   ← RLS: path must match auth.uid()

Cloudinary  (external CDN)
  └── roomlet/{userId}/gallery/{filename}
```

---

## Indexes

```sql
idx_profiles_username          ON profiles (username)
idx_profiles_user_id           ON profiles (user_id)
idx_profiles_updated_at        ON profiles (updated_at DESC)
idx_profiles_username_trgm     ON profiles USING GIN (username gin_trgm_ops)
idx_sections_profile_id        ON sections (profile_id)
idx_sections_profile_position  ON sections (profile_id, position ASC)
idx_sections_profile_visible   ON sections (profile_id, position ASC) WHERE visible = true
idx_sections_content_gin       ON sections USING GIN (content)
```

`idx_profiles_username_trgm` exists in anticipation of a username search / autocomplete feature (e.g. `WHERE username ILIKE '%query%'`). If that feature is never built, the index can be dropped — it adds write overhead with no read benefit until a `LIKE`/`ILIKE` or `%` query uses it.

---

## RLS Policies

| Table | Operation | Rule |
|-------|-----------|------|
| profiles | SELECT | Public — anyone can read |
| profiles | INSERT | `auth.uid() = user_id` |
| profiles | UPDATE | `auth.uid() = user_id` |
| profiles | DELETE | `auth.uid() = user_id` |
| sections | SELECT | `visible = true` OR `auth.uid() = profile.user_id` |
| sections | INSERT | `auth.uid() = profile.user_id` (subquery) |
| sections | UPDATE | `auth.uid() = profile.user_id` (subquery) |
| sections | DELETE | `auth.uid() = profile.user_id` (subquery) |
| storage (avatars) | INSERT/UPDATE/DELETE | `name LIKE 'avatars/' \|\| auth.uid() \|\| '-%'` |
| storage (banners) | INSERT/UPDATE/DELETE | `name LIKE 'banners/' \|\| auth.uid() \|\| '-%'` |
| storage | SELECT | Public |

---

## DB Functions

| Function | Type | Purpose |
|----------|------|---------|
| `create_profile_for_user(user_id, username, display_name)` | SECURITY DEFINER | Sanitised profile creation — validates username format, checks uniqueness, prevents duplicates |
| `reorder_sections(profile_id, section_ids[])` | SECURITY DEFINER | Atomic position update — verifies ownership inside the function |
| `set_updated_at()` | Trigger function | Auto-sets `updated_at = NOW()` on every UPDATE |
| `prevent_username_change()` | Trigger function | Blocks username changes after creation |
| `enforce_section_limit()` | Trigger function | Caps sections per profile at 50 |
| `handle_new_user()` | Trigger function | **Not deployed.** Safety-net stub — creates a default profile on `auth.users` INSERT. Enable only if you want automatic profile creation independent of the signup flow. |

---

## Security Boundaries

```
Public (no auth)               Authenticated (session required)
──────────────────────────────┼──────────────────────────────────
GET /[username]                GET /api/profile
GET /api/sections?profile_id=  POST /api/profile
GET /                          PATCH /api/profile
GET /login                     POST /api/sections
GET /signup                    PATCH /api/sections
                               DELETE /api/sections
                               POST /api/upload/gallery
                               POST /api/revalidate
                               GET /dashboard
                               Direct Supabase client calls
                               (protected by RLS)
```

---

## Dependency Map

```
Next.js 14.0.0 (App Router)
├── @supabase/ssr 0.1.0              createBrowserClient / createServerClient
├── @supabase/supabase-js 2.40.0     core client
├── cloudinary 2.8.0                 server-only (gallery upload route)
├── zod 3.22.4                       server-only (API route validation)
├── lucide-react 0.294.0             icons
└── tailwindcss 3.3.5                utility CSS

All versions pinned (no ^ prefix).
```
