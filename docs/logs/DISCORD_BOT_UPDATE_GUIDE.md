# Discord RSS Bot - Add New Categories

## Issue
Discord bot is not tracking the new categories: Comics, Lifestyle, and Fashion

## Root Cause
The Discord RSS bot has hardcoded category URLs. When new categories are added to Rheirs, the bot needs to be manually updated to track them.

## Solution

### RSS Feed URLs for New Categories

Add these RSS feed URLs to your Discord bot configuration:

```
Comics:
https://rheirs.app/api/feed/rss?category=comics

Lifestyle:
https://rheirs.app/api/feed/rss?category=lifestyle

Fashion:
https://rheirs.app/api/feed/rss?category=fashion
```

### All Available Category Feeds

For reference, here are all the category-specific RSS feeds:

```
All Collections (no filter):
https://rheirs.app/api/feed/rss

Art:
https://rheirs.app/api/feed/rss?category=art

Comics:
https://rheirs.app/api/feed/rss?category=comics

Design:
https://rheirs.app/api/feed/rss?category=design

Fashion:
https://rheirs.app/api/feed/rss?category=fashion

Illustration:
https://rheirs.app/api/feed/rss?category=illustration

Lifestyle:
https://rheirs.app/api/feed/rss?category=lifestyle

Photography:
https://rheirs.app/api/feed/rss?category=photography
```

## How to Update Discord Bot

Depending on which Discord RSS bot you're using:

### If using **RSS Bot** or similar:

1. Go to the Discord channel where the bot posts
2. Use the bot's command to add new feeds (usually `/rss add` or similar)
3. Add each of the three new category URLs above

### If using a custom bot:

1. Update the bot's configuration file where RSS feeds are defined
2. Add the three new category URLs
3. Restart the bot to pick up the new feeds

### Testing

After adding the feeds, test by:
1. Creating a new section in one of the new categories (Comics, Lifestyle, or Fashion)
2. Publishing it
3. Waiting for the bot's polling interval (usually 5-15 minutes)
4. Check if it appears in the Discord channel

## Future-Proofing

To avoid this issue when adding new categories in the future:

**Option 1: Use the "All Collections" feed**
- Use the main RSS feed without category filter
- Bot will post ALL new collections regardless of category
- URL: `https://rheirs.app/api/feed/rss`

**Option 2: Auto-discovery**
- If your bot supports it, create an endpoint that lists all available categories
- Bot can periodically check for new categories and auto-add them

**Option 3: Discord webhook notifications**
- Add a webhook trigger in Rheirs when new sections are published
- Bypasses RSS polling entirely
- More real-time updates

## Category Slugs Reference

When adding new categories in the future, use these slug patterns:

| Category Name | Slug | RSS URL |
|--------------|------|---------|
| Art | `art` | `?category=art` |
| Comics | `comics` | `?category=comics` |
| Design | `design` | `?category=design` |
| Fashion | `fashion` | `?category=fashion` |
| Illustration | `illustration` | `?category=illustration` |
| Lifestyle | `lifestyle` | `?category=lifestyle` |
| Photography | `photography` | `?category=photography` |

## Verification

To verify a category RSS feed is working:
1. Open the URL in a browser
2. You should see XML content starting with `<?xml version="1.0"...`
3. Check that `<category>` tags match the expected category name

Example test URLs:
- https://rheirs.app/api/feed/rss?category=comics
- https://rheirs.app/api/feed/rss?category=lifestyle
- https://rheirs.app/api/feed/rss?category=fashion
