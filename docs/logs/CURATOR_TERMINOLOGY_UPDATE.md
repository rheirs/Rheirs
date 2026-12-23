# Creator → Curator Terminology Update

**Date**: July 24, 2026  
**Status**: ✅ Complete

## Overview

Updated all "Creator" references to "Curator" throughout the codebase to better align with Rheirs's identity as a curation platform rather than a pure creation platform.

## Changes Made

### 1. Core Type Definitions
**File**: `src/shared/lib/types.ts`
- ✅ Updated `PublishedSection` interface field from `creator` to `curator`

### 2. Component Rename
**Files**: 
- ✅ Renamed `CreatorCard.tsx` → `CuratorCard.tsx` (used smart_relocate)
- ✅ Updated all internal references and props within the component

### 3. Page Updates

#### Gallery & Discovery Pages
- ✅ `src/app/(public)/gallery/page.tsx` - Updated featured/recent sections to use `curator`
- ✅ `src/app/(public)/gallery/[category]/page.tsx` - Updated category sections
- ✅ `src/app/(public)/discover-list/page.tsx` - Updated list view
- ✅ `src/app/(public)/discover/[tag]/page.tsx` - Updated tag discovery
- ✅ `src/app/(public)/discover/page.tsx` - Updated empty state text
- ✅ `src/features/gallery/components/DiscoverListView.tsx` - Updated component comments and display
- ✅ `src/features/gallery/components/SectionCard.tsx` - Updated props usage

#### Curator Directory Page
- ✅ **Renamed route**: `/creators` → `/curators`
- ✅ Moved `src/app/(public)/creators/page.tsx` → `src/app/(public)/curators/page.tsx`
- ✅ Updated page metadata: title and description
- ✅ Renamed interface: `Creator` → `Curator`
- ✅ Renamed variables: `creators` → `curators`, `creatorsMap` → `curatorsMap`
- ✅ Updated function name: `CreatorsPage` → `CuratorsPage`
- ✅ Updated all UI text: "Creators" → "Curators"

#### Homepage
- ✅ `src/app/(public)/page.tsx`
  - Updated interface: `Creator` → `Curator`
  - Updated variables: `creators` → `curators`, `creatorsMap` → `curatorsMap`
  - Updated section heading: "Featured Creators" → "Featured Curators"
  - Updated description: "See how creators are using Rheirs" → "See how curators are using Rheirs"
  - Updated all map references and function logic

#### Profile & Section Pages
- ✅ `src/app/(public)/s/[sectionId]/page.tsx`
  - Updated comments: "Creator header" → "Curator header"
  - Updated comment: "Count creator's other published sections" → "Count curator's other published sections"
  - Updated text: "only published section from this creator" → "only published section from this curator"
- ✅ `src/app/(public)/[username]/[section]/page.tsx`
  - Updated comments: "Creator Info" → "Curator Info", "Creator Header Card" → "Curator Header Card"

### 4. Navigation
**File**: `src/shared/components/Navbar.tsx`
- ✅ Updated desktop nav link: `/creators` → `/curators`
- ✅ Updated mobile nav link: `/creators` → `/curators`
- ✅ Updated link text: "Creators" → "Curators"

### 5. Metadata & SEO
- ✅ `src/app/layout.tsx` - Updated keywords from "creator portfolio" to "curator portfolio"
- ✅ `src/app/(public)/gallery/page.tsx` - Updated description to reference "curators"
- ✅ Individual profile pages retain `creator` and `twitter.creator` fields (these are standard SEO metadata fields, not user-facing text)

## Files Changed Summary

### Renamed Files (1)
1. `src/app/(public)/creators/page.tsx` → `src/app/(public)/curators/page.tsx`

### Modified Files (14)
1. `src/shared/lib/types.ts`
2. `src/features/gallery/components/CuratorCard.tsx` (renamed)
3. `src/features/gallery/components/DiscoverListView.tsx`
4. `src/features/gallery/components/SectionCard.tsx`
5. `src/app/(public)/curators/page.tsx` (renamed & updated)
6. `src/app/(public)/page.tsx`
7. `src/app/(public)/gallery/page.tsx`
8. `src/app/(public)/gallery/[category]/page.tsx`
9. `src/app/(public)/discover-list/page.tsx`
10. `src/app/(public)/discover/page.tsx`
11. `src/app/(public)/discover/[tag]/page.tsx`
12. `src/app/(public)/s/[sectionId]/page.tsx`
13. `src/app/(public)/[username]/[section]/page.tsx`
14. `src/shared/components/Navbar.tsx`
15. `src/app/layout.tsx`

## Verification

✅ All TypeScript diagnostics pass  
✅ No compilation errors  
✅ All references updated consistently  
✅ Navbar routes updated to new `/curators` path  

## Notes

- Kept `creator` and `twitter.creator` in metadata objects as these are standard SEO/OpenGraph field names
- The change emphasizes Rheirs's core value proposition as a curation platform
- All user-facing text now uses "Curator" terminology consistently

## Testing Recommendations

1. Test `/curators` page loads correctly
2. Verify all gallery pages display curator information
3. Confirm discover pages show curator details
4. Check section detail pages reference curators properly
5. Ensure navbar links navigate to `/curators` correctly
