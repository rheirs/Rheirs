# Feed API Quick Reference Card

**Status**: Ready to use after migration 028  
**Date**: July 29, 2026

---

## 🚀 Quick Start

### 1. Start Dev Server
```bash
npm run dev
```

### 2. Apply Database Migration (REQUIRED FIRST TIME)
```bash
# In Supabase Dashboard → SQL Editor, run:
# db/migrations/028_add_nsfw_column.sql
```

### 3. Test Endpoints
```bash
npm run test:feed
```

---

## 📡 MonitoRSS Setup (Zero Code)

### Basic RSS Feed
```
http://localhost:3000/api/feed/rss
```

**Production**:
```
https://rheirs.app/api/feed/rss
```

### Category-Specific Feeds

| Category | Local URL | Production URL |
|----------|-----------|----------------|
| Photography | `http://localhost:3000/api/feed/rss?category=photography` | `https://rheirs.app/api/feed/rss?category=photography` |
| Art | `http://localhost:3000/api/feed/rss?category=art` | `https://rheirs.app/api/feed/rss?category=art` |
| Gaming | `http://localhost:3000/api/feed/rss?category=gaming` | `https://rheirs.app/api/feed/rss?category=gaming` |
| Design | `http://localhost:3000/api/feed/rss?category=design` | `https://rheirs.app/api/feed/rss?category=design` |
| Music | `http://localhost:3000/api/feed/rss?category=music` | `https://rheirs.app/api/feed/rss?category=music` |
| Writing | `http://localhost:3000/api/feed/rss?category=writing` | `https://rheirs.app/api/feed/rss?category=writing` |

### MonitoRSS Commands

1. Invite MonitoRSS to your Discord server
2. In your target channel:
   ```
   /rss add http://localhost:3000/api/feed/rss
   ```
3. Configure polling interval (default: 5-15 min)
4. Customize embed template (optional)

**Note**: RSS is always SFW-only, no NSFW content

---

## 🤖 Koffy Bot Integration (Custom)

### Primary Endpoint (Recommended)
```
http://localhost:3000/api/feed/latest
```

**Production**:
```
https://rheirs.app/api/feed/latest
```

### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 20 | Items per request (max: 50) |
| `since` | ISO 8601 | - | Only items after this timestamp |
| `category` | string | - | Filter by category slug |
| `nsfw` | boolean | false | Include NSFW (bot must filter by channel) |
| `cursor` | string | - | Section ID for pagination |

### Example Requests

```bash
# Latest 10 items
curl "http://localhost:3000/api/feed/latest?limit=10"

# Only photography
curl "http://localhost:3000/api/feed/latest?category=photography"

# Polling (new items since last check)
curl "http://localhost:3000/api/feed/latest?since=2026-07-29T00:00:00Z"

# Pagination
curl "http://localhost:3000/api/feed/latest?cursor=abc123&limit=20"
```

### Response Format

```json
{
  "items": [
    {
      "id": "abc123",
      "title": "My Portfolio",
      "section_url": "https://rheirs.app/s/abc123",
      "thumbnail_url": "https://cloudinary.com/...",
      "category": {
        "id": "uuid",
        "name": "Photography",
        "slug": "photography",
        "icon": "camera"
      },
      "creator": {
        "username": "johndoe",
        "display_name": "John Doe",
        "avatar_url": "https://..."
      },
      "published_at": "2026-07-29T14:30:00Z",
      "is_nsfw": false,
      "view_count": 42
    }
  ],
  "cursor": "xyz789",
  "has_more": true
}
```

---

## 📖 Documentation

### For Koffy Implementation
**👉 Read**: `docs/guides/DISCORD_BOT_INTEGRATION.md`

**Contains**:
- Complete plugin code (TypeScript)
- Polling setup (90 seconds recommended)
- Discord embed formatting
- NSFW channel filtering
- Multi-channel setup
- Error handling
- State persistence

**Quick snippet**:
```typescript
// Poll every 90 seconds
setInterval(async () => {
  const res = await fetch(
    `https://rheirs.app/api/feed/latest?since=${lastCheck.toISOString()}`
  )
  const { items } = await res.json()
  
  for (const item of items) {
    // Check NSFW filtering
    if (item.is_nsfw && !channel.nsfw) continue
    
    // Post to Discord
    await channel.send({ embeds: [createEmbed(item)] })
  }
  
  lastCheck = new Date()
}, 90000)
```

### Complete API Reference
**Read**: `docs/features/FEED_API.md`

### 5-Minute Guide
**Read**: `docs/features/FEED_API_QUICK_START.md`

### Deployment Guide
**Read**: `docs/guides/FEED_API_DEPLOYMENT.md`

---

## 🔧 Available Categories

Use these slugs in the `category` parameter:

| Slug | Name | Icon |
|------|------|------|
| `photography` | Photography | 📷 |
| `art` | Art | 🎨 |
| `gaming` | Gaming | 🎮 |
| `design` | Design | ✨ |
| `music` | Music | 🎵 |
| `writing` | Writing | ✍️ |

---

## ⚙️ Recommended Settings

### For Custom Koffy Plugin

| Setting | Value | Reason |
|---------|-------|--------|
| **Poll Interval** | 90-120 seconds | Balance real-time vs API load |
| **Limit per Poll** | 10-20 items | Prevent spam after downtime |
| **Use `since` param** | ✅ Always | Only fetch new content |
| **Channel NSFW Check** | ✅ Required | Filter NSFW in SFW channels |

### For MonitoRSS

| Setting | Value |
|---------|-------|
| **Feed URL** | `https://rheirs.app/api/feed/rss` |
| **Poll Interval** | 5-15 minutes (MonitoRSS default) |
| **NSFW Content** | Never included (always SFW) |

---

## 🐛 Troubleshooting

### Dev Server Not Running
```bash
# Terminal 1
npm run dev

# Terminal 2 (test)
npm run test:feed
```

### Empty Feed Response
1. Check if published sections exist in database
2. Verify migration 028 was applied
3. Remove filters and test base endpoint

### RSS Validation Failed
1. Visit: https://validator.w3.org/feed/
2. Enter your RSS URL
3. Fix any XML/MIME type issues

### Bot Not Posting
1. Verify Discord channel permissions
2. Check channel ID is correct
3. Review bot logs for errors
4. Test API manually with curl

---

## 📊 Testing Checklist

Before using in production:

- [ ] Dev server running (`npm run dev`)
- [ ] Migration 028 applied (is_nsfw column exists)
- [ ] Test suite passes (`npm run test:feed`)
- [ ] RSS validates at validator.w3.org
- [ ] JSON response has expected structure
- [ ] Category filtering works
- [ ] NSFW filtering works (when content exists)
- [ ] Pagination cursor works
- [ ] Thumbnail URLs are valid

---

## 🎯 Decision Matrix

**Choose MonitoRSS if:**
- ✅ You want zero-code setup
- ✅ 5-15 min polling delay is acceptable
- ✅ Only SFW content needed
- ✅ Standard embeds are fine

**Choose Custom Koffy Plugin if:**
- ✅ You need 1-2 min real-time updates
- ✅ Channel-aware NSFW filtering required
- ✅ Custom embed formatting wanted
- ✅ Multiple category-specific channels
- ✅ Full control over bot behavior

**Recommendation**: Use Custom Koffy Plugin (you already have Bluesky/Pixiv pattern)

---

## 📞 Quick Links

| Resource | Path |
|----------|------|
| **Koffy Guide** | `docs/guides/DISCORD_BOT_INTEGRATION.md` |
| **Full API Docs** | `docs/features/FEED_API.md` |
| **Quick Start** | `docs/features/FEED_API_QUICK_START.md` |
| **Migration Guide** | `db/migrations/APPLY_028_NSFW_COLUMN.md` |
| **Test Script** | `scripts/test-feed-api.js` |

---

## 🚦 Next Steps

1. **Right now**: Start dev server (`npm run dev`)
2. **Before first use**: Apply migration 028
3. **Then**: Test endpoints (`npm run test:feed`)
4. **For MonitoRSS**: Use RSS URL in MonitoRSS bot
5. **For Koffy**: Read `DISCORD_BOT_INTEGRATION.md` and implement plugin

---

Last updated: July 29, 2026

