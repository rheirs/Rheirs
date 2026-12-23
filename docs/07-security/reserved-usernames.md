# Reserved Usernames System

## Overview
Rheirs implements a dual-layer username reservation system to prevent:
- **Routing conflicts** with Next.js app routes
- **Impersonation** of brands, payment services, and official accounts
- **Security issues** from role-based usernames (admin, moderator, etc.)

## Protection Layers

### 1. Client-Side Validation
**Location:** `src/shared/lib/reservedUsernames.ts`

```typescript
import { validateUsername } from '@/shared/lib/reservedUsernames';

const result = validateUsername('gallery');
if (!result.valid) {
  console.log(result.reason); 
  // "This username is reserved and cannot be used."
}
```

**Use this in:**
- Signup forms
- Profile edit forms
- Username availability checkers
- Real-time validation

### 2. Database-Level Protection
**Location:** `db/migrations/019_reserved_usernames.sql`

- Creates `reserved_usernames` table with all restricted names
- Implements `validate_username()` Postgres function
- Adds `BEFORE INSERT` trigger on `profiles` table
- **Cannot be bypassed** - even direct database access is blocked

## Reserved Categories

| Category | Examples | Why Reserved |
|----------|----------|--------------|
| **App Routes** | `gallery`, `dashboard`, `api`, `discover` | Conflicts with Next.js routing |
| **Rheirs Variants** | `roomlet`, `roomletofficial`, `getroomlet` | Official brand protection |
| **Major Brands** | `google`, `facebook`, `netflix`, `spotify` | Prevents impersonation |
| **Financial** | `paypal`, `stripe`, `visa`, `cashapp` | Phishing prevention |
| **Role Terms** | `admin`, `moderator`, `staff`, `verified` | Authority impersonation |
| **Generic** | `null`, `test`, `admin`, `anonymous` | Technical/system conflicts |

## Adding New Reserved Usernames

When adding a new route or needing to reserve more usernames:

### Step 1: Update Client-Side List
Edit `src/shared/lib/reservedUsernames.ts`:

```typescript
const APP_ROUTES = [
  // ... existing routes
  "new-route", // Add here
];
```

### Step 2: Update Database
Run a new migration:

```sql
INSERT INTO reserved_usernames (username, category) VALUES
  ('new-route', 'app_route');
```

Or manually via Supabase SQL Editor:
```sql
INSERT INTO reserved_usernames (username, category) VALUES
  ('youtube', 'brand'),
  ('mynewroute', 'app_route');
```

## Validation Rules

Beyond the reserved list, usernames must also:
- ✅ Be 3-20 characters long
- ✅ Contain only letters, numbers, and underscores
- ✅ Not be on the reserved list (case-insensitive)

Examples:
```typescript
validateUsername('ab')           // ❌ Too short
validateUsername('my-username')  // ❌ Hyphens not allowed
validateUsername('admin')        // ❌ Reserved
validateUsername('Admin')        // ❌ Reserved (case-insensitive)
validateUsername('cool_user123') // ✅ Valid
```

## Security Note

**Username changes are prevented** after account creation via:
- `profiles_prevent_username_change` trigger (existing)
- Usernames are immutable for security and consistency

## Testing Reserved Usernames

### Test Cases:
```typescript
// Should be blocked
validateUsername('gallery')  // app route
validateUsername('Admin')    // role (case-insensitive)
validateUsername('PayPal')   // financial (case-insensitive)
validateUsername('google')   // brand

// Should pass
validateUsername('john_doe')
validateUsername('artist123')
validateUsername('creator_2024')
```

### Database Test:
```sql
-- Should fail with "username is reserved"
INSERT INTO profiles (user_id, username, email) 
VALUES ('some-uuid', 'admin', 'test@test.com');

-- Should succeed
INSERT INTO profiles (user_id, username, email) 
VALUES ('some-uuid', 'cool_creator', 'test@test.com');
```

## Implementation Checklist

- [x] Created `reserved_usernames` table
- [x] Added validation trigger
- [x] Created TypeScript validation utility
- [ ] Integrate validation into signup flow
- [ ] Add real-time username checker UI
- [ ] Show helpful error messages
- [ ] Test with Supabase Auth signup

## Future Enhancements

1. **Real-time availability checker** - Show green checkmark as user types
2. **Suggestions** - If "john" is taken, suggest "john_123", "john_art", etc.
3. **Profanity filter** - Add content moderation layer
4. **Internationalization** - Support Unicode usernames
5. **Premium usernames** - Allow verified accounts to claim brand names

## Related Files

- `src/shared/lib/reservedUsernames.ts` - Client validation
- `db/migrations/019_reserved_usernames.sql` - Database protection
- `db/supabase-sql-rules.sql` - Profile policies
- `src/features/profile/hooks/useProfile.ts` - Profile updates
