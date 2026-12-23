# Feed API Documentation

## Overview

The Feed API provides two endpoints for consuming Rheirs content externally:

1. **JSON Feed** (`/api/feed/latest`) - Optimized for Discord bots and custom integrations
2. **RSS Feed** (`/api/feed/rss`) - Standard RSS 2.0 for generic feed readers and MonitoRSS

Both endpoints expose published gallery sections with rich metadata, thumbnails, and filtering capabilities.

---

## JSON Feed API

### Endpoint

```
GET /api/feed/latest
```

### Purpose

Returns the latest published sections in a structured JSON format optimized for:
- Discord bots polling for new content
- Custom integrations requiring full control over formatting
- Applications needing rich metadata and pagination

### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `category` | string | No | - | Filter by category slug (e.g., `photography`, `art`, `gaming`) |
| `nsfw` | boolean | No | `false` | Include NSFW content (requires channel-level NSFW checking in bot) |
| `limit` | number | No | `20` | Number of items to return (max: 50) |
| `since` | ISO 8601 | No | - | Only return items published after this timestamp |
| `cursor` | string | No | - | Section ID for pagination - returns items after this section |

### Response Format

```json
{
  "items": [
    {
      "id": "uuid",
      "title": "My Photography Portfolio",
      "section_url": "https://rheirs.app/s/uuid",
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
        "avatar_url": "https://cloudinary.com/..."
      },
      "published_at": "2025-01-15T14:30:00Z",
      "is_nsfw": false,
      "view_count": 42
    }
  ],
  "cursor": "uuid-of-last-item",
  "has_more": true
}
```

### Response Fields

- **items**: Array of section objects
  - **id**: Unique section identifier
  - **title**: Section title
  - **section_url**: Direct link to the section page
  - **thumbnail_url**: First image from gallery/image/carousel blocks (fallback to OG image)
  - **category**: Category metadata
  - **creator**: Profile information
  - **published_at**: Publication timestamp (ISO 8601)
  - **is_nsfw**: NSFW flag (currently always `false`, TODO)
  - **view_count**: Number of views
- **cursor**: ID of the last item (for pagination)
- **has_more**: Whether more items are available

### Example Usage

#### Basic Request
```bash
curl "https://rheirs.app/api/feed/latest?limit=10"
```

#### Filter by Category
```bash
curl "https://rheirs.app/api/feed/latest?category=photography&limit=20"
```

#### Polling for New Content
```bash
# First request
curl "https://rheirs.app/api/feed/latest?limit=5"

# Subsequent polls - only get items after last check
curl "https://rheirs.app/api/feed/latest?since=2025-01-15T14:30:00Z"
```

#### Pagination
```bash
# First page
curl "https://rheirs.app/api/feed/latest?limit=20"
# Response includes: "cursor": "abc123..."

# Next page
curl "https://rheirs.app/api/feed/latest?limit=20&cursor=abc123..."
```

### Error Responses

#### 400 Bad Request
```json
{
  "error": "Invalid query parameters",
  "details": [
    {
      "code": "invalid_type",
      "path": ["limit"],
      "message": "Expected number, received string"
    }
  ]
}
```

#### 404 Not Found
```json
{
  "error": "Category \"invalid-category\" not found"
}
```

#### 500 Internal Server Error
```json
{
  "error": "Failed to fetch feed"
}
```

---

## RSS Feed

### Endpoint

```
GET /api/feed/rss
```

### Purpose

Returns a standard RSS 2.0 XML feed for:
- MonitoRSS and other RSS-to-Discord bridges
- Generic RSS readers (Feedly, Inoreader, etc.)
- Public consumption without requiring custom parsing

**IMPORTANT: Always SFW-only.** NSFW content is never included in the RSS feed for safety and compatibility.

### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `category` | string | No | - | Filter by category slug |
| `limit` | number | No | `20` | Number of items (max: 50) |

### Response Format

Standard RSS 2.0 XML:

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Rheirs - Latest Collections</title>
    <link>https://rheirs.app</link>
    <description>Discover the latest creative collections...</description>
    <language>en</language>
    <lastBuildDate>Wed, 15 Jan 2025 14:30:00 GMT</lastBuildDate>
    <atom:link href="https://rheirs.app/api/feed/rss" rel="self" type="application/rss+xml" />
    
    <item>
      <title>My Photography Portfolio</title>
      <link>https://rheirs.app/s/uuid</link>
      <guid isPermaLink="true">https://rheirs.app/s/uuid</guid>
      <pubDate>Wed, 15 Jan 2025 14:30:00 GMT</pubDate>
      <category>Photography</category>
      <author>John Doe</author>
      <description>
        <![CDATA[
          <p><img src="https://cloudinary.com/..." /></p>
          <p>By John Doe • Photography</p>
          <p>42 views</p>
        ]]>
      </description>
      <enclosure url="https://cloudinary.com/..." type="image/jpeg" />
    </item>
  </channel>
</rss>
```

### Example Usage

#### Basic RSS Feed
```bash
curl "https://rheirs.app/api/feed/rss"
```

#### Category-Filtered RSS
```bash
curl "https://rheirs.app/api/feed/rss?category=art"
```

#### MonitoRSS Setup

1. Add feed URL to MonitoRSS: `https://rheirs.app/api/feed/rss`
2. Configure Discord channel
3. Customize embed template (optional)
4. For category-specific feeds, use: `https://rheirs.app/api/feed/rss?category=photography`

---

## Discord Bot Integration

### Recommended Approach: Custom Polling Plugin

The best approach is to create a custom plugin in your Discord bot (Koffy) that polls the JSON feed API every 1-2 minutes.

#### Advantages
- Full control over embed formatting
- Channel-aware NSFW filtering
- Near real-time updates (1-2 min latency)
- No exposed ports or webhooks needed
- Reuses your existing Bluesky/Pixiv polling pattern

#### Implementation Pattern

```typescript
// Pseudo-code for Discord bot plugin
class RheirsFeedPlugin {
  private lastCheck: Date = new Date()
  private pollInterval = 60000 // 1 minute

  async initialize() {
    setInterval(() => this.pollFeed(), this.pollInterval)
  }

  async pollFeed() {
    // Poll for new items since last check
    const response = await fetch(
      `https://rheirs.app/api/feed/latest?since=${this.lastCheck.toISOString()}&limit=10`
    )
    const feed = await response.json()

    for (const item of feed.items) {
      // Check if target channel is NSFW before posting NSFW content
      if (item.is_nsfw && !targetChannel.nsfw) {
        continue // Skip NSFW content in SFW channels
      }

      await this.postToDiscord(item)
    }

    this.lastCheck = new Date()
  }

  async postToDiscord(item) {
    const embed = {
      title: item.title,
      url: item.section_url,
      image: { url: item.thumbnail_url },
      author: {
        name: item.creator.display_name,
        icon_url: item.creator.avatar_url
      },
      fields: [
        { name: 'Category', value: item.category.name, inline: true },
        { name: 'Views', value: item.view_count.toString(), inline: true }
      ],
      timestamp: item.published_at,
      color: getCategoryColor(item.category.slug)
    }

    await channel.send({ embeds: [embed] })
  }
}
```

### Alternative: MonitoRSS

For simpler needs, MonitoRSS can consume the RSS feed:
- ✅ Easy setup, no coding required
- ✅ Good for public/general-purpose channels
- ❌ No NSFW filtering capability
- ❌ Limited embed customization
- ❌ Slower polling intervals (typically 5-15 min)

---

## NSFW Content Handling

### Current State
- NSFW flagging is **not yet implemented** in the database
- All content is currently treated as SFW (`is_nsfw: false`)

### Future Implementation Plan

1. **Database Schema**: Add `is_nsfw` boolean to `sections` table
2. **User Tagging**: Allow creators to mark sections as NSFW during publishing
3. **Tag-Based Detection**: Auto-detect NSFW based on tags (e.g., `nsfw`, `mature`)
4. **Content Moderation**: Admin tools to override NSFW flags

### NSFW Gating Strategy

| Consumer | NSFW Handling |
|----------|---------------|
| **JSON API** | Accepts `nsfw=true` param, but returns data — bot must check `channel.nsfw` before posting |
| **RSS Feed** | **Always SFW-only**, never includes NSFW content |
| **Web UI** | User preference toggle with age verification gate |

**Why this approach?**
- Discord.js provides `channel.nsfw` boolean, enabling per-channel filtering
- RSS has no channel awareness — unsafe to include NSFW content
- Web UI can implement user-level preferences with proper age gates

---

## Rate Limiting & Caching

### Current Behavior
- No rate limiting implemented (rely on Next.js edge caching)
- RSS feed has `Cache-Control: public, s-maxage=60, stale-while-revalidate=30`

### Recommended Bot Polling
- **Interval**: 1-2 minutes for JSON feed
- **Batch size**: 10-20 items per poll
- **Use `since` parameter**: Only fetch new content since last poll

### Future Considerations
- Implement rate limiting if abuse occurs (e.g., 60 requests/min per IP)
- Add ETag support for efficient polling

---

## Thumbnail Selection Logic

The API automatically selects the best thumbnail from section blocks:

1. **Gallery block** - First image from gallery
2. **Image block** - Single image URL
3. **Carousel block** - First carousel image
4. **Fallback** - OpenGraph image (`/s/{sectionId}/opengraph-image`)

This ensures every feed item has a visual preview, even if the section contains only text blocks.

---

## Migration Path: Follow-Button Feature

The current feed API provides **global** updates (all new published sections). A future **per-section follow system** will enable:

- User subscriptions to specific sections
- Notifications only for "new image added" events
- Ignoring text edits and metadata changes

**Deferred to v2** — ship the global feed first, gather usage data, then design the follow system with clear semantics.

---

## Examples & Testing

### Test the JSON API

```bash
# Get latest 5 items
curl "https://rheirs.app/api/feed/latest?limit=5" | jq

# Get photography items
curl "https://rheirs.app/api/feed/latest?category=photography" | jq

# Poll for updates
curl "https://rheirs.app/api/feed/latest?since=2025-01-15T00:00:00Z" | jq
```

### Test the RSS Feed

```bash
# Basic RSS
curl "https://rheirs.app/api/feed/rss"

# Category RSS
curl "https://rheirs.app/api/feed/rss?category=art"

# Validate RSS (using online validator)
# https://validator.w3.org/feed/
```

### Discord Embed Preview

Use the JSON API response to construct a Discord embed:

```json
{
  "title": "Sunset Photography Series",
  "url": "https://rheirs.app/s/abc123",
  "color": 16744448,
  "image": { "url": "https://cloudinary.com/..." },
  "author": {
    "name": "Jane Photographer",
    "icon_url": "https://cloudinary.com/avatar.jpg"
  },
  "fields": [
    { "name": "Category", "value": "Photography", "inline": true },
    { "name": "Views", "value": "156", "inline": true }
  ],
  "timestamp": "2025-01-15T14:30:00Z"
}
```

---

## API Versioning

Currently unversioned (`/api/feed/latest`). If breaking changes are needed in the future:
- Add versioning: `/api/v2/feed/latest`
- Maintain v1 for at least 6 months
- Document migration path in changelog

---

## Related Documentation

- [Gallery Discovery System](./DISCOVERY_SYSTEM.md)
- [Tags & Discovery](./TAGS_AND_DISCOVERY.md)
- [Content Moderation](../CONTENT_MODERATION.md)
- [API Routes Deployment](../guides/api-routes-deployment.md)

---

## Support

For questions or issues:
1. Check the [GitHub Issues](https://github.com/yourusername/rheirs/issues)
2. Review the [Contributing Guide](../../CONTRIBUTING.md)
3. Contact the maintainers

Last updated: 2025-01-15
