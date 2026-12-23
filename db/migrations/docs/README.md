# Database Migrations

Clean, canonical migration files for Rheirs database schema.

## Quick Start (Fresh Install)

Apply migrations in this order:

```sql
-- 1. Core schema
\i 001_block_based_sections.sql

-- 2. Gallery discovery system (combined 002-007)
\i 002-007_gallery_discovery_combined.sql

-- 3. Category updates and fixes
\i 008_update_categories.sql
\i 009_grant_categories_permissions.sql
\i 010_remove_subcategories.sql

-- 4. Features
\i 011_view_tracking.sql
\i 012_add_admin_role.sql
\i 013_tags_system.sql

-- 5. RLS and policy fixes
\i 014_fix_rls_published_sections.sql
\i 015_reports_insert_policy.sql
\i 016_fix_reports_rls.sql
\i 018_admin_sections_policies.sql

-- 6. Reserved usernames
\i 019_reserved_usernames.sql

-- 7. Featured content curation
\i 024_featured_content_curation.sql
```

**Total**: 14 migration files (some are combined)

## Schema Overview

### Core Tables (001)
- `profiles` - User profiles
- `sections` - Content sections with JSON blocks
- Block-based content system

### Gallery System (002-007 combined)
- `categories` - Content categories
- `section_views` - View tracking
- `reports` - Content moderation
- Publishing workflow
- Indexes and seed data

### Features (008-019)
- Category management and RLS
- View tracking system
- Admin role system
- Tags and tagging
- RLS policy fixes
- Reserved usernames

### Featured Content (024)
- `featured_sections` - Manual curation
- Priority-based ordering
- Optional expiry timestamps
- Admin-controlled featured content

## File Organization

```
db/migrations/
├── 001-019, 024         Active migrations (apply in order)
├── MIGRATION_ORDER.md   Detailed application order
├── README.md           This file
├── README_FEATURED_CONTENT.md  Featured content guide
├── CLEANUP_DEPRECATED.md       How deprecated files were archived
└── archive/            
    ├── deprecated/      Superseded individual files (002-007, 021)
    └── 020-023/         Over-engineered version (archived)
```

## Key Migrations

### 001: Foundation
Core tables and block-based content system.

### 002-007: Gallery Discovery
Combined migration containing:
- Categories (002)
- Publishing (003)  
- Indexes (004)
- Views (005)
- Reports (006)
- Seed data (007)

Use the combined file, not individual 002-007 files.

### 024: Featured Content
Clean, simple manual curation system:
- No mode switching
- No algorithmic scoring
- Just: admin picks, sets priority, optional expiry

## Testing After Migration

```sql
-- List all tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- Verify featured_sections schema
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'featured_sections'
ORDER BY ordinal_position;

-- Test featured content query
SELECT fs.*, s.title
FROM featured_sections fs
JOIN sections s ON fs.section_id = s.id
WHERE s.published = true
  AND (fs.featured_until IS NULL OR fs.featured_until >= NOW())
ORDER BY fs.priority ASC;
```

## Common Issues

### "relation does not exist"
- Apply migrations in order from 001 onwards
- Don't skip numbers (except 017, 020-023 which don't exist)

### "already exists"
- Migration already applied, skip to next
- Or check if partial application needs cleanup

### Featured content not showing
- Verify 024 is applied (not old 020 series)
- Check `featured_sections` table has only 8 columns
- Run cleanup from `archive/023_cleanup_featured_APPLY_ME.sql` if needed

## Maintenance

### Adding New Migrations
- Use next available number (025+)
- Document in MIGRATION_ORDER.md
- Test on clean database

### Deprecating Old Migrations
- Move to `archive/deprecated/`
- Update MIGRATION_ORDER.md
- Add note in this README

---

**Status**: Clean, consolidated migration set  
**Last Cleanup**: After featured content simplification (024)  
**Next Available**: 025
