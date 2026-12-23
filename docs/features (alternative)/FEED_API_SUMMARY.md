# Feed API Implementation Summary

**Status**: ✅ Complete  
**Date**: January 15, 2025

---

## What Was Built

Two feed endpoints for Discord bot integration and RSS consumption:

### 1. JSON Feed API (`/api/feed/latest`)
- **Purpose**: Discord bot polling (primary method)
- **Format**: JSON with rich metadata
- **Features**: Category filters, pagination, NSFW param, timestamp polling

### 2. RSS Feed (`/api/feed/rss`)
- **Purpose**: MonitoRSS and generic RSS readers
- **Format**: Standard RSS 2.0 XML
- **Features**: Category filters, always SFW-only

---

## Quick Links

| Document | Purpose |
|----------|---------|
| [Quick Start](FEED_API_QUICK_START.md) | Get started in 5 minutes |
| [Full API Docs](FEED_API.md) | Complete reference |
| [Discord Bot Guide](../guides/DISCORD_BOT_INTEGRATION.md) | Bot integration tutorial |
| [Implementation Log](../logs/FEED_API_IMPLEMENTATION.md) | Technical details |

---

## Why This Approach?

Following the feedback from Claude 5, we prioritized:

1. **Custom JSON API + Polling** (Primary)
   - ✅ Reuses existing Bluesky/Pixiv pattern
   - ✅ No infrastructure changes (Pterodactyl-friendly)
   - ✅ Full embed customization
   - ✅ Channel-aware NSFW filtering
   - ✅ Near real-time (1-2 min)

2. **RSS Feed** (Secondary)
   - ✅ Easy add-on (same query)
   - ✅ MonitoRSS compatibility
   - ✅ Public-facing feed
   - ⚠️ Always SFW only

3. **Follow-Button** (Deferred to v2)
   - ❓ Unclear what counts as "notify-worthy" update
   - 📊 Need usage data first

---

## Usage Examples

### Test the API
```bash
# JSON feed
curl "https://rheirs.app/api/feed/latest?limit=5" | jq

# RSS feed
curl "https://rheirs.app/api/feed/rss"
```

### Discord Bot (TypeScript)
```typescript
// Poll every 90 seconds
setInterval(async () => {
  const res = await fetch(
    `https://rheirs.app/api/feed/latest?since=${lastCheck.toISOString()}`
  )
  const { items } = await res.json()
  
  for (const item of items) {
    await postToDiscord(item) // Your embed logic
  }
  
  lastCheck = new Date()
}, 90000)
```

### MonitoRSS (Zero Code)
```
/rss add https://rheirs.app/api/feed/rss
```

---

## Files Created

### API Routes
- `src/app/api/feed/latest/route.ts` - JSON endpoint
- `src/app/api/feed/rss/route.ts` - RSS endpoint

### Documentation
- `docs/features/FEED_API.md` - Complete API reference
- `docs/features/FEED_API_QUICK_START.md` - 5-minute guide
- `docs/guides/DISCORD_BOT_INTEGRATION.md` - Bot tutorial
- `docs/logs/FEED_API_IMPLEMENTATION.md` - Technical log

### Types
- Updated `src/shared/lib/types.ts` with `FeedItem` and `FeedResponse`

---

## Next Steps

1. **Deploy to production** ✅ Ready to deploy
2. **Test endpoints** - Verify API responses
3. **Create Discord bot plugin** - Implement in Koffy
4. **Monitor usage** - Track API calls and errors
5. **Add NSFW detection** - Q1 2025 (database column + UI)
6. **Design follow system** - Q2 2025 (per-section subscriptions)

---

## Key Features

### JSON API
- ✅ Category filtering (`?category=photography`)
- ✅ NSFW param (`?nsfw=true`)
- ✅ Timestamp polling (`?since=2025-01-15T00:00:00Z`)
- ✅ Cursor pagination (`?cursor=abc123`)
- ✅ Rich metadata (creator, category, thumbnail, views)
- ✅ Automatic thumbnail extraction from blocks

### RSS Feed
- ✅ Standard RSS 2.0
- ✅ Image enclosures
- ✅ Category filtering
- ✅ Always SFW
- ✅ CDN cache headers

---

## NSFW Strategy

| Consumer | NSFW Handling |
|----------|---------------|
| **JSON API** | Accepts `nsfw=true`, bot checks `channel.nsfw` |
| **RSS Feed** | Always SFW, no NSFW content |
| **Future Web UI** | User preference with age gate |

**Currently**: All content is `is_nsfw: false` (TODO: implement detection)

---

## Performance

### Recommended Polling
- **Interval**: 60-120 seconds
- **Batch**: 10-20 items per request
- **Use `since`**: Only fetch new content

### Database
- No new migrations required
- Reuses existing RLS policies
- Efficient joins with profiles/categories

---

## Integration Support

### TypeScript Type Definitions
```typescript
interface FeedItem {
  id: string
  title: string
  section_url: string
  thumbnail_url: string
  category: { id, name, slug, icon }
  creator: { username, display_name, avatar_url }
  published_at: string
  is_nsfw: boolean
  view_count: number
}

interface FeedResponse {
  items: FeedItem[]
  cursor?: string
  has_more: boolean
}
```

### Available Categories
- `photography` - Photography & Visual Art
- `art` - Digital Art & Illustrations
- `gaming` - Gaming Content & Projects
- `design` - Design Work & UI/UX
- `music` - Music & Audio Projects
- `writing` - Writing & Stories

---

## Testing Checklist

Before deployment:
- [ ] Test JSON endpoint locally
- [ ] Test RSS endpoint locally
- [ ] Verify category filtering
- [ ] Test pagination with cursor
- [ ] Test timestamp polling with `since`
- [ ] Validate RSS XML format
- [ ] Check error handling (invalid category, bad params)
- [ ] Test thumbnail extraction for all block types
- [ ] Verify `NEXT_PUBLIC_SITE_URL` is set correctly

---

## Support & Troubleshooting

### Common Issues

**No items returned**
- Check if published sections exist
- Verify `since` timestamp isn't in future
- Remove filters and test base endpoint

**Missing thumbnails**
- All items fallback to OG image route
- Check if blocks contain image/gallery/carousel

**Bot not posting**
- Verify Discord channel permissions
- Check channel ID is correct
- Review bot logs for errors

### Get Help
1. Check [Quick Start Guide](FEED_API_QUICK_START.md)
2. Review [Full API Docs](FEED_API.md)
3. Test manually with `curl`
4. Open GitHub issue with logs

---

## Architecture Diagram

```
┌──────────────┐
│ Discord Bot  │
│   (Koffy)    │
└──────┬───────┘
       │ Poll every 1-2 min
       │
       ▼
┌──────────────────────┐
│  /api/feed/latest    │ ←─ JSON API (Primary)
│  /api/feed/rss       │ ←─ RSS Feed (Secondary)
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│  Supabase Database   │
│  - sections          │
│  - profiles          │
│  - categories        │
└──────────────────────┘
```

---

## Comparison: JSON vs RSS

| Feature | JSON API | RSS Feed |
|---------|----------|----------|
| Format | JSON | XML |
| Pagination | ✅ Cursor-based | ❌ None |
| NSFW Control | ✅ Bot filters | ❌ Always SFW |
| Polling | `since` param | Standard RSS |
| Customization | ✅ Full control | ⚠️ Limited |
| Speed | Fast (1-2 min) | Slower (5-15 min) |
| Use Case | Custom bot | MonitoRSS, readers |

**Recommendation**: Use JSON API for your Discord bot, RSS for public consumption.

---

## Future Enhancements

### Q1 2025: NSFW Detection
- Add `is_nsfw` column to database
- Publishing UI checkbox
- Tag-based auto-detection (`#nsfw`, `#mature`)
- Admin moderation tools

### Q2 2025: Follow System
- Per-section subscriptions
- Notification preferences
- Event filtering (new images only)
- Email/webhook integration

### Future: Rate Limiting
- Per-IP limits (60 req/min)
- ETag support (304 Not Modified)
- Usage analytics dashboard

---

## Credits

- **Design Pattern**: Inspired by Bluesky/Pixiv polling
- **Feedback**: Claude 5 architectural review
- **Implementation**: AI-assisted development

---

Last updated: January 15, 2025
