# Rheirs Scripts

Utility scripts for testing, development, and maintenance.

---

## Feed API Test Script

**File**: `test-feed-api.js`

Tests both JSON and RSS feed endpoints with various query parameters.

### Usage

```bash
# Test against local development server
npm run dev  # In another terminal
node scripts/test-feed-api.js

# Test against production
NEXT_PUBLIC_SITE_URL=https://rheirs.app node scripts/test-feed-api.js
```

### What It Tests

1. ✅ Basic JSON feed (`/api/feed/latest`)
2. ✅ Category filtering (`?category=photography`)
3. ✅ Timestamp polling (`?since=`)
4. ✅ Invalid category handling (404 error)
5. ✅ Basic RSS feed (`/api/feed/rss`)
6. ✅ RSS category filtering
7. ✅ Limit capping (max 50 items)

### Sample Output

```
╔════════════════════════════════════════════════════════════╗
║           Rheirs Feed API Test Suite                     ║
╚════════════════════════════════════════════════════════════╝
ℹ Base URL: http://localhost:3000
ℹ Time: 2025-01-15T14:30:00.000Z

============================================================
Testing: JSON Feed - Basic
URL: http://localhost:3000/api/feed/latest?limit=5
============================================================
ℹ Status: 200 OK
ℹ Duration: 156ms
ℹ Content-Type: application/json
✓ Request successful
ℹ Items returned: 5
ℹ Has more: true

First item:
{
  "id": "abc123",
  "title": "My Portfolio",
  "category": "Photography",
  "creator": "John Doe",
  "published_at": "2025-01-15T12:00:00Z",
  "view_count": 42
}

...

╔════════════════════════════════════════════════════════════╗
║                     Test Summary                           ║
╚════════════════════════════════════════════════════════════╝

Total tests: 7
✓ Passed: 7

Success rate: 100.0%

✓ All tests passed! 🎉
```

---

## Adding New Scripts

When adding a new script:

1. **Create the file**: `scripts/your-script.js`
2. **Add documentation**: Update this README
3. **Add to package.json** (optional):
   ```json
   {
     "scripts": {
       "test:feed": "node scripts/test-feed-api.js"
     }
   }
   ```
4. **Include usage examples**: Show how to run it
5. **Handle errors gracefully**: Exit with proper codes

---

## Script Guidelines

### Environment Variables

Access environment variables:
```javascript
const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
```

### Error Handling

Exit with appropriate codes:
```javascript
process.exit(0)  // Success
process.exit(1)  // Failure
```

### Output

Use clear, colored output:
```javascript
console.log('\x1b[32m✓ Success\x1b[0m')  // Green
console.log('\x1b[31m✗ Error\x1b[0m')    // Red
console.log('\x1b[33m⚠ Warning\x1b[0m')  // Yellow
```

### Async Operations

Always handle promises:
```javascript
async function main() {
  try {
    await doSomething()
  } catch (error) {
    console.error(error)
    process.exit(1)
  }
}

main()
```

---

## Future Scripts

Ideas for additional scripts:

- **Database seeding**: Populate test data
- **Migration runner**: Run database migrations
- **Image optimization**: Batch optimize Cloudinary images
- **Analytics export**: Export view statistics
- **Backup generator**: Create database backups
- **Performance profiler**: Test page load times

---

## Related Documentation

- [Feed API Documentation](../docs/features/FEED_API.md)
- [Discord Bot Integration](../docs/guides/DISCORD_BOT_INTEGRATION.md)
- [Contributing Guide](../CONTRIBUTING.md)

---

Last updated: January 15, 2025
