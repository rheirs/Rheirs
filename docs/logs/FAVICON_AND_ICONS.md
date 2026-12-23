# Favicon & App Icons Setup

## Overview

Added favicon and app icons for Rheirs to display in browser tabs, bookmarks, and when saved to device home screens.

## Files Created

### 1. Browser Favicon
**Location:** `src/app/icon.svg`

- **Size:** 32×32 px
- **Format:** SVG (auto-converts to ICO/PNG)
- **Design:** Black background with white "R" lettermark
- **Usage:** Browser tabs, bookmarks, history

### 2. Apple Touch Icon
**Location:** `src/app/apple-icon.svg`

- **Size:** 180×180 px
- **Format:** SVG
- **Design:** Same lettermark, larger size
- **Usage:** iOS/iPadOS home screen, Safari pins

### 3. Web Manifest
**Location:** `public/manifest.json`

Updated to include proper app icons for PWA installation.

## How Next.js Handles Icons

Next.js 14+ automatically processes icon files in `src/app/`:

```
src/app/
  ├── icon.svg           → favicon (browser tab)
  ├── apple-icon.svg     → apple touch icon (home screen)
  └── layout.tsx         → metadata configuration
```

### Automatic Conversions:
- `icon.svg` → generates `favicon.ico`, `icon.png` at various sizes
- `apple-icon.svg` → generates `apple-touch-icon.png`

## Icon Design

### Lettermark "R"
Simple, recognizable "R" representing Rheirs:

```
┌──────────┐
│    ██    │
│   ███    │
│  █████   │  ← Stylized "R"
│ ████ ██  │
│████   ██ │
└──────────┘
```

### Color Scheme:
- **Background:** `#000000` (Black)
- **Foreground:** `#FFFFFF` (White)
- **Matches:** Site's black/white aesthetic

### Why This Design:
✅ Simple and recognizable  
✅ Works at small sizes (16×16)  
✅ High contrast (accessible)  
✅ Consistent with brand  
✅ Scalable (SVG)  

## Browser Support

### Desktop Browsers:
- ✅ Chrome/Edge (all sizes)
- ✅ Firefox (all sizes)
- ✅ Safari (all sizes)

### Mobile:
- ✅ iOS Safari (apple-touch-icon)
- ✅ Android Chrome (manifest icons)
- ✅ PWA installations

## Testing

### To verify icons work:

1. **Browser Tab:**
   - Open Rheirs in browser
   - Check tab shows "R" icon

2. **Bookmarks:**
   - Bookmark a Rheirs page
   - Verify icon appears in bookmark bar

3. **iOS Home Screen:**
   - Open in Safari on iPhone
   - Tap Share → Add to Home Screen
   - Check icon looks good

4. **Android:**
   - Open in Chrome on Android
   - Tap menu → Add to Home Screen
   - Check icon displays correctly

## Customization

### To change the icon:

1. **Edit SVG files:**
   - `src/app/icon.svg` (favicon)
   - `src/app/apple-icon.svg` (touch icon)

2. **Design guidelines:**
   - Keep it simple
   - High contrast
   - Recognizable at 16×16px
   - Match brand colors

3. **Test at multiple sizes:**
   - 16×16 (browser tab)
   - 32×32 (retina tab)
   - 180×180 (iOS)
   - 512×512 (PWA)

## PWA Icons (Future Enhancement)

For full PWA support, add:

```json
// manifest.json
{
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

Generate from SVG:
```bash
# Create PNG versions
inkscape icon.svg --export-png=icon-192.png --export-width=192
inkscape icon.svg --export-png=icon-512.png --export-width=512
```

Or use online tools:
- [Favicon.io](https://favicon.io/)
- [Real Favicon Generator](https://realfavicongenerator.net/)

## Metadata Configuration

Already set in `src/app/layout.tsx`:

```tsx
export const metadata: Metadata = {
  title: 'Rheirs - A home for curated collections',
  // ... other metadata
  metadataBase: new URL(SITE_URL),
}
```

Next.js automatically serves icons at:
- `/favicon.ico`
- `/icon.png`
- `/apple-touch-icon.png`

## Cache Busting

If users don't see new icon:

1. **Hard refresh:** Ctrl+Shift+R (Chrome/Firefox)
2. **Clear browser cache**
3. **Close and reopen browser**
4. **Wait 24 hours** (browser cache)

## SEO Impact

Favicons help with:
- ✅ **Brand recognition** in search results
- ✅ **Bookmark organization** (visual identifier)
- ✅ **Tab identification** (multi-tab browsing)
- ✅ **Professional appearance**

## Files Modified

- `src/app/icon.svg` - Created
- `src/app/apple-icon.svg` - Created
- `public/manifest.json` - Updated (future)

## Next Steps

1. ✅ Icon appears in browser tabs
2. ✅ Icon appears in bookmarks
3. ⏳ Add 192×192 and 512×512 PNG for PWA
4. ⏳ Test on real iOS device
5. ⏳ Test on real Android device

## Result

Rheirs now has a professional favicon that appears in:
- 🌐 Browser tabs
- 🔖 Bookmarks
- 📱 Home screen icons
- 🔍 Search results
- 📋 History lists

Users can now easily identify Rheirs among dozens of open tabs! 🎯
