# Section Iframe Embedding

## Overview

Rheirs sections can be embedded in external websites, Notion pages, and any platform that supports iframe embedding. This feature allows users to share their content across the web while maintaining full styling and functionality.

## Features

- **Easy embed code generation** - One-click copy of ready-to-use iframe code
- **Theme customization** - Choose between light and dark themes
- **Responsive sizing** - Configurable width and height
- **Clean embed UI** - Minimal design with attribution
- **Security** - Only published sections can be embedded
- **SEO-friendly** - Proper meta tags and structured data

## How It Works

### For Users

1. **Publish your section** - Section must be approved and published
2. **Click the embed icon** (`</>`) in the dashboard next to your published section
3. **Customize settings**:
   - Choose theme (dark/light)
   - Set width (e.g., "100%" or "800px")
   - Set height in pixels
4. **Copy embed code** - One-click copy to clipboard
5. **Paste anywhere** - Works in Notion, WordPress, Webflow, etc.

### Embed URL Format

```
https://yoursite.com/embed/{sectionId}?theme=dark
```

Query parameters:
- `theme` - "dark" or "light" (default: "dark")

### Embed Code Example

```html
<iframe 
  src="https://yoursite.com/embed/abc123?theme=dark" 
  width="100%" 
  height="600px" 
  frameborder="0" 
  allowfullscreen
  title="My Awesome Section"
></iframe>
```

## Technical Implementation

### Routes

**Embed Page**: `/embed/[sectionId]/page.tsx`
- Server-rendered for SEO
- Fetches section data from database
- Only shows published sections
- Returns 404 for unpublished/non-existent sections

**Client Component**: `/embed/[sectionId]/EmbedSectionClient.tsx`
- Renders section with all block types
- Shows minimal UI (no navbar/footer)
- Includes creator attribution
- "View Full" link to main section page
- "Powered by Rheirs" footer

### Components

**EmbedCodeDialog**: `src/shared/components/EmbedCodeDialog.tsx`
- Modal dialog for embed code generation
- Theme selection (dark/light)
- Width/height customization
- Live preview link
- Copy to clipboard functionality
- Usage tips for common platforms

**BlockSectionEditor Integration**:
- Embed button (`</>` icon) appears for published sections
- Opens EmbedCodeDialog when clicked
- Located next to copy link button

### Security & Headers

**next.config.js** configuration:
```javascript
{
  source: '/embed/:path*',
  headers: [
    {
      key: 'X-Frame-Options',
      value: 'ALLOWALL', // Allow embedding in any iframe
    },
    {
      key: 'Content-Security-Policy',
      value: "frame-ancestors *", // Allow all origins to embed
    },
  ],
}
```

**Note**: Only the `/embed/*` routes allow iframe embedding. Regular pages maintain SAMEORIGIN protection.

### Styling

Embedded sections use the same block components as the main site but with:
- No navbar or footer
- Minimal header with creator attribution
- Clean, focused layout
- Full responsive support
- Theme-aware colors (light/dark)

## Supported Platforms

### Notion
1. Type `/embed` in Notion
2. Paste your embed URL or full iframe code
3. Notion will render the iframe

### WordPress
1. Add HTML block
2. Paste embed code
3. Preview and publish

### Webflow
1. Drag "Embed" component
2. Paste embed code
3. Publish site

### Custom HTML Sites
Simply paste the embed code wherever you want the section to appear.

## Limitations

- **Published sections only** - Must be approved and published to embed
- **No editing in embed** - Embed is read-only view
- **Full-page sections recommended** - Very tall sections may need height adjustment
- **External images required** - Sections with locally-hosted images won't work (use Cloudinary/R2)

## Best Practices

### For Users

1. **Test your embed** - Use the preview link before sharing
2. **Adjust height** - Set height based on your content length
3. **Use responsive width** - "100%" works best for most sites
4. **Choose appropriate theme** - Match your destination site's theme
5. **Keep sections focused** - Shorter sections embed better

### For Developers

1. **Optimize images** - Ensure all images are optimized and hosted on CDN
2. **Test cross-origin** - Verify embed works from different domains
3. **Monitor performance** - Embedded sections should load quickly
4. **Handle errors gracefully** - Show appropriate 404 for missing sections
5. **Maintain attribution** - Keep "Powered by Rheirs" footer

## Analytics

Track embed usage by monitoring `/embed/*` route access in your analytics platform:
- Embed page views
- Most embedded sections
- Referrers (where embeds are placed)
- Theme preferences

## Future Enhancements

- [ ] Auto-height detection
- [ ] Custom branding options (premium feature)
- [ ] Embed analytics dashboard
- [ ] Multiple theme options
- [ ] Lazy loading for performance
- [ ] Embed usage limits per user tier

## Troubleshooting

### Embed not showing
- Check if section is published
- Verify embed URL is correct
- Check browser console for errors
- Ensure platform allows iframes

### Styling issues
- Try different theme (dark/light)
- Adjust width/height
- Check if platform strips iframe attributes

### Performance issues
- Optimize images in section
- Reduce number of blocks
- Use CDN-hosted assets

## Support

For embed-related issues:
1. Check section is published
2. Test embed URL directly in browser
3. Verify iframe code is complete
4. Contact support with section ID

---

**Embed your content anywhere and grow your audience! 🚀**
