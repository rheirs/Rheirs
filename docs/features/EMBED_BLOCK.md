# Embed Block Feature

## Overview
The Embed Block allows users to embed external content from popular services (YouTube, Spotify, Twitter, etc.) and custom iframes within their sections, similar to Notion's embed functionality.

## Features

### Supported Services
- **YouTube** - Automatically converts watch URLs to embed format
- **Spotify** - Embeds tracks, albums, and playlists
- **Twitter/X** - Embeds tweets
- **Vimeo** - Embeds videos
- **SoundCloud** - Embeds tracks
- **CodePen** - Embeds pens
- **Rheirs Sections** - Embeds other Rheirs sections (via `/embed/` URLs)
- **Generic iframes** - Any HTTPS URL with sandboxing

### Auto-Detection
Click the "Auto-detect" button after entering a URL to automatically:
- Parse the service type
- Convert to proper embed URL
- Set appropriate aspect ratio
- Apply security settings

### Customization Options

#### Aspect Ratio
- **16:9** - Widescreen (default for videos)
- **4:3** - Standard format
- **1:1** - Square
- **Auto** - Custom height (shows height input field)

#### Custom Height
When aspect ratio is set to "Auto", you can specify a custom height in pixels (200-1000px).

#### Advanced: Custom iframe HTML
For advanced users, you can paste custom iframe HTML. The system will:
- Sanitize dangerous attributes (onclick, onload, etc.)
- Remove javascript: protocols
- Add sandbox attributes for untrusted sources
- Validate the iframe structure

## Security

### Trusted Domains
The following domains are whitelisted as trusted (no sandboxing):
- youtube.com, youtu.be
- spotify.com, open.spotify.com
- twitter.com, x.com
- vimeo.com
- soundcloud.com
- codepen.io
- codesandbox.io
- stackblitz.com
- replit.com
- figma.com
- miro.com
- notion.so
- airtable.com
- typeform.com

### Untrusted Sources
For generic/unknown URLs, the iframe is sandboxed with:
```html
sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
```

### Validation
- Only HTTP and HTTPS protocols allowed
- Blocks localhost and private IPs in production
- Sanitizes iframe HTML to remove dangerous attributes
- Prevents XSS attacks via javascript: URLs

## Circular Embed Prevention
The system checks for Rheirs embed URLs to prevent circular references:
- Only `/embed/` routes are recognized as embeddable
- Other Rheirs URLs are treated as generic embeds

## Implementation

### Files Created
- `src/shared/lib/embed-parser.ts` - URL parsing and validation
- `src/features/sections/components/blocks/EmbedBlock.tsx` - Block component

### Files Modified
- `src/shared/lib/types.ts` - Added 'embed' to BlockType and embed fields to BlockContent
- `src/features/sections/components/BlockPicker.tsx` - Added embed option
- `src/features/sections/components/BlockSectionEditor.tsx` - Added embed editor UI
- `src/app/(public)/s/[sectionId]/SectionPageClient.tsx` - Added embed rendering
- `src/app/(public)/[username]/[section]/page.tsx` - Added embed rendering

### Database
No database migration needed - embed content is stored in the existing `blocks.content` JSONB column.

## Usage

### For Users
1. Add an "Embed" block from the block picker
2. Paste a URL (e.g., https://youtube.com/watch?v=...)
3. Click "Auto-detect" to parse the URL
4. Customize aspect ratio if needed
5. Preview shows live embed

### For Developers
```typescript
// Example embed block content
{
  embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
  embedType: 'youtube',
  aspectRatio: '16/9',
  height: 400
}

// Or with custom HTML
{
  embedHtml: '<iframe src="..." width="100%" height="400"></iframe>',
  aspectRatio: 'auto',
  height: 400
}
```

## Future Enhancements
- [ ] Add more service providers (Instagram, TikTok, etc.)
- [ ] Implement circular embed detection for Rheirs sections
- [ ] Add embed preview thumbnails
- [ ] Support oEmbed protocol for automatic discovery
- [ ] Add embed size presets (small, medium, large)
- [ ] Cache embed metadata for performance

## Related Features
- **Iframe Embedding** - Sections can be embedded via `/embed/[sectionId]` routes
- **Security** - Input validation and sanitization
- **Block System** - Modular content blocks architecture
