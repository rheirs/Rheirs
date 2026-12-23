# Feed API Quick Start

Get started with Rheirs's feed API in 5 minutes.

---

## 🚀 Instant Testing

### JSON Feed

```bash
# Latest 10 items
curl "https://rheirs.app/api/feed/latest?limit=10" | jq

# Photography only
curl "https://rheirs.app/api/feed/latest?category=photography" | jq

# Since timestamp (for polling)
curl "https://rheirs.app/api/feed/latest?since=2025-01-15T00:00:00Z" | jq
```

### RSS Feed

```bash
# All content (SFW only)
curl "https://rheirs.app/api/feed/rss"

# Category-specific
curl "https://rheirs.app/api/feed/rss?category=art"
```

---

## 📡 Discord Bot (5-Minute Setup)

### TypeScript/JavaScript

```typescript
interface FeedItem {
  id: string
  title: string
  section_url: string
  thumbnail_url: string
  category: { name: string; slug: string }
  creator: { display_name: string; avatar_url: string | null }
  published_at: string
  view_count: number
}

// Poll every 90 seconds
setInterval(async () => {
  const response = await fetch(
    'https://rheirs.app/api/feed/latest?since=' + 
    lastCheck.toISOString()
  )
  const { items } = await response.json()

  for (const item of items) {
    await postToDiscord(item)
  }

  lastCheck = new Date()
}, 90000)
```

### Python

```python
import requests
import time
from datetime import datetime

last_check = datetime.now().isoformat()

while True:
    response = requests.get(
        f'https://rheirs.app/api/feed/latest?since={last_check}'
    )
    feed = response.json()
    
    for item in feed['items']:
        post_to_discord(item)
    
    last_check = datetime.now().isoformat()
    time.sleep(90)  # 90 seconds
```

---

## 🤖 MonitoRSS (Zero Code)

1. Invite [MonitoRSS](https://monitorss.xyz) to your Discord server
2. Use command: `/rss add https://rheirs.app/api/feed/rss`
3. Configure target channel
4. Done! (Polls every 5-15 minutes)

**Category-specific feeds:**
- Photography: `https://rheirs.app/api/feed/rss?category=photography`
- Art: `https://rheirs.app/api/feed/rss?category=art`
- Gaming: `https://rheirs.app/api/feed/rss?category=gaming`

---

## 📋 Response Format

### JSON Feed
```json
{
  "items": [
    {
      "id": "abc123",
      "title": "My Portfolio",
      "section_url": "https://rheirs.app/s/abc123",
      "thumbnail_url": "https://cloudinary.com/...",
      "category": { "name": "Photography", "slug": "photography" },
      "creator": { "display_name": "John Doe", "username": "john" },
      "published_at": "2025-01-15T14:30:00Z",
      "is_nsfw": false,
      "view_count": 42
    }
  ],
  "has_more": true
}
```

### RSS Feed
Standard RSS 2.0 XML with:
- Title, link, description
- Embedded image preview
- Creator name and category
- Publication date

---

## 🎨 Discord Embed Example

```typescript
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
  color: 0x3B82F6 // Blue
}

await channel.send({ embeds: [embed] })
```

---

## 🔐 NSFW Handling

| Method | NSFW Support |
|--------|--------------|
| **JSON API** | ✅ Accepts `nsfw=true` param (bot must filter by channel) |
| **RSS Feed** | ❌ Always SFW only |

**Bot implementation:**
```typescript
if (item.is_nsfw && !channel.nsfw) {
  return // Skip NSFW in SFW channels
}
```

---

## ⚙️ Available Categories

Current categories (use `slug` in API):
- `photography` - Photography & Visual Art
- `art` - Digital Art & Illustrations
- `gaming` - Gaming Content & Projects
- `design` - Design Work & UI/UX
- `music` - Music & Audio Projects
- `writing` - Writing & Stories

---

## 📊 Polling Best Practices

| Setting | Recommendation | Reason |
|---------|----------------|--------|
| **Interval** | 60-120 seconds | Balance real-time vs API load |
| **Limit** | 10-20 items | Prevent spam after downtime |
| **Use `since`** | ✅ Always | Only fetch new content |
| **Error handling** | Retry with backoff | Network issues happen |

---

## 🐛 Quick Troubleshooting

### No items returned
- ✅ Check if any content is published on Rheirs
- ✅ Verify `since` timestamp isn't in the future
- ✅ Try without filters first

### Missing images
- ✅ All items have `thumbnail_url` (fallback to OG image)
- ✅ Check Cloudinary CDN availability
- ✅ Verify Discord has `EMBED_LINKS` permission

### Bot not posting
- ✅ Check Discord channel permissions
- ✅ Verify channel ID is correct
- ✅ Check if NSFW filtering is blocking content

---

## 📚 Full Documentation

- [Complete API Reference](./FEED_API.md)
- [Discord Bot Integration Guide](../guides/DISCORD_BOT_INTEGRATION.md)
- [Gallery Discovery System](./DISCOVERY_SYSTEM.md)

---

## 🆘 Need Help?

1. Test API manually: `curl "https://rheirs.app/api/feed/latest" | jq`
2. Check response format matches examples
3. Review bot logs for errors
4. Open an issue on GitHub

Last updated: 2025-01-15
