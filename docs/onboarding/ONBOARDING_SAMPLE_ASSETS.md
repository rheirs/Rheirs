# Sample Assets for Onboarding Template

This document contains ready-to-use placeholder content for your onboarding template. You can use these temporarily while you prepare your own branded assets.

## 📸 Sample Gallery Images (Royalty-Free)

These Unsplash images are currently in use and work well:

```typescript
export const TEMPLATE_GALLERY_IMAGES = [
  // 1. Abstract colorful gradient
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
  
  // 2. Team collaboration
  'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&q=80',
  
  // 3. Business meeting
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80',
  
  // 4. Woman with laptop
  'https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?w=800&q=80',
  
  // 5. Woman in yellow
  'https://images.unsplash.com/photo-1556157382-97eda2d62296?w=800&q=80',
  
  // 6. Woman in glasses
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&q=80',
  
  // 7. Woman smiling
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=800&q=80',
  
  // 8. Man portrait
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
  
  // 9. Woman with dark hair
  'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=800&q=80',
]
```

**Note**: These are Unsplash images which are free to use, but for production you should:
1. Host them on your own R2/Cloudinary
2. Or use your own branded content
3. Unsplash API has rate limits

## 🎵 Sample Audio Tracks (Royalty-Free)

### Option 1: SoundHelix (Currently Used)
```typescript
audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
audioTitle: 'Welcome to Rheirs'
audioArtist: 'Sample Track'
```

**Pros**: Free, no attribution required
**Cons**: Generic computer-generated music

### Option 2: Free Music Archive
```typescript
audioUrl: 'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/...'
audioTitle: '[Your chosen track]'
audioArtist: '[Artist name]'
```

**Check**: https://freemusicarchive.org/
**License**: Verify each track's license (most require attribution)

### Option 3: YouTube Audio Library
Download and host on your R2/Cloudinary:
- https://www.youtube.com/audiolibrary
- Many tracks are attribution-free
- Good variety of genres and moods

### Option 4: Incompetech (Kevin MacLeod)
```typescript
audioUrl: '[Your hosted URL]'
audioTitle: '[Track name]'
audioArtist: 'Kevin MacLeod'
```

**Check**: https://incompetech.com/music/
**License**: Free with attribution
**Popular tracks**: "Cipher", "Wallpaper", "Sneak Out"

## 🎨 Recommended Image Themes

When choosing your own images, consider showcasing:

### Art & Design
- Digital illustrations
- Photography portfolios
- Graphic design work
- 3D renders
- Concept art

### Lifestyle & Personal
- Travel photography
- Fashion lookbooks
- Product photography
- Food & culinary
- Interior design

### Creative & Professional
- Work-in-progress shots
- Behind-the-scenes
- Studio setups
- Process documentation
- Finished projects

## 📐 Image Specifications

**Recommended specs for onboarding gallery**:

- **Dimensions**: 800x800px minimum (square)
- **Format**: JPG or WebP (PNG if transparency needed)
- **File size**: < 200KB per image (optimized)
- **Aspect ratio**: 1:1 (square) works best
- **Quality**: 80-85% compression
- **Total weight**: All 9 images < 1.5MB combined

**Tools for optimization**:
- [TinyPNG](https://tinypng.com/) - Quick compression
- [Squoosh](https://squoosh.app/) - Advanced control
- Cloudinary/R2 - Automatic optimization

## 🎵 Audio Specifications

**Recommended specs for sample track**:

- **Duration**: 2-3 minutes (short enough to not be annoying)
- **Format**: MP3 (best compatibility)
- **Bitrate**: 128kbps (good balance of quality/size)
- **File size**: < 3MB
- **Mood**: Upbeat, welcoming, not distracting
- **Volume**: Normalized (not too loud)

**Export settings**:
- Sample rate: 44.1kHz
- Channels: Stereo
- Constant bitrate (CBR)

## 🖼️ Album Cover Art Specifications

**Recommended specs**:

- **Dimensions**: 500x500px minimum
- **Format**: JPG or WebP
- **File size**: < 100KB
- **Aspect ratio**: 1:1 (square)
- **Content**: Simple, clean design that represents the track

## 🌐 Hosting Options

### Cloudinary (Recommended)
```typescript
// Example URLs after upload
imageUrl: 'https://res.cloudinary.com/YOUR_CLOUD/image/upload/v123/onboarding/image1.jpg'
audioUrl: 'https://res.cloudinary.com/YOUR_CLOUD/video/upload/v123/onboarding/track.mp3'
```

**Pros**: 
- Automatic optimization
- CDN delivery
- Transform on-the-fly
- You're already using it

### R2 Bucket
```typescript
// Example URLs
imageUrl: 'https://YOUR_BUCKET.r2.dev/onboarding/image1.jpg'
audioUrl: 'https://YOUR_BUCKET.r2.dev/onboarding/track.mp3'
```

**Pros**:
- Cost-effective for larger files
- Good for audio/video
- Direct S3-compatible API

### Hybrid Approach
- **Images**: Cloudinary (optimization + transforms)
- **Audio**: R2 (cost-effective for larger files)

## 🎯 Content Strategy

### For Creator-Focused Platform
Show examples of what creators can build:
- Portfolio pieces
- Artwork galleries
- Photography collections
- Design showcases

### For General Audience
Show versatility and possibilities:
- Mix of personal + professional
- Different content types
- Various aesthetic styles
- Diverse use cases

### For Niche Community
Show what resonates with your target audience:
- Genre-specific art (anime, photography, etc.)
- Community-relevant content
- Cultural touchstones
- Aspirational examples

## 📋 Asset Checklist

Before going live:

- [ ] 9 gallery images uploaded to hosting
- [ ] Images optimized (< 200KB each)
- [ ] All images load quickly (test on mobile)
- [ ] Audio track uploaded
- [ ] Audio file optimized (< 3MB)
- [ ] Album cover art added
- [ ] All URLs updated in code
- [ ] Test on multiple devices
- [ ] Verify no broken links
- [ ] Check mobile responsiveness
- [ ] Confirm licensing/rights for all assets

## 🔄 Updating Assets Later

To update template assets after launch:

1. Upload new assets to hosting
2. Update URLs in `src/shared/constants/onboarding-template.ts`
3. Deploy changes
4. Existing users keep their template (unchanged)
5. New signups get new template

**Note**: This only affects new users going forward. Existing users' sections remain unchanged.

## 💡 Pro Tips

**Images**:
- Use cohesive color palette across all 9
- Tell a story with your image selection
- Show progression or variety
- Include one "hero" image that stands out

**Audio**:
- Fade in/out for professional feel
- Test on different devices (phone, desktop)
- Consider cultural diversity in music choice
- Avoid lyrics if possible (less distracting)

**Performance**:
- Lazy load gallery images
- Preload audio metadata only (not full file)
- Use WebP for images where supported
- Implement progressive loading

## 🆘 Troubleshooting

**Images not loading?**
- Check CORS settings on hosting
- Verify URLs are publicly accessible
- Test URLs in browser directly
- Check console for errors

**Audio not playing?**
- Verify format is MP3
- Check CORS headers
- Test URL directly in browser
- Verify file isn't corrupted

**Slow loading?**
- Optimize file sizes
- Use CDN delivery
- Enable caching headers
- Consider WebP format

## 📚 Additional Resources

- [Unsplash](https://unsplash.com/) - Free high-quality photos
- [Pexels](https://www.pexels.com/) - Free stock photos & videos
- [Free Music Archive](https://freemusicarchive.org/) - Royalty-free music
- [Pixabay](https://pixabay.com/) - Free images, videos, music
- [TinyPNG](https://tinypng.com/) - Image compression
- [Cloudinary Docs](https://cloudinary.com/documentation) - Image/audio optimization

---

**Remember**: The placeholder content works fine for testing! Focus on getting the flow right first, then polish the assets later.
