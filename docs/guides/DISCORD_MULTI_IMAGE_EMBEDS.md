# Discord Multi-Image Embeds Guide

How to display multiple images from Rheirs collections in Discord using the feed API.

---

## 📊 New API Response Format

The feed API now returns an `images` array with all images from a section:

```json
{
  "id": "abc123",
  "title": "My Art Collection",
  "section_url": "https://rheirs.app/s/abc123",
  "thumbnail_url": "https://cloudinary.com/first-image.jpg",
  "images": [
    "https://cloudinary.com/image1.jpg",
    "https://cloudinary.com/image2.jpg",
    "https://cloudinary.com/image3.jpg",
    "https://cloudinary.com/image4.jpg"
  ],
  "image_count": 4,
  "category": { "name": "Art", "slug": "art" },
  "creator": { "display_name": "Artist Name" },
  "published_at": "2026-07-29T...",
  "view_count": 42
}
```

---

## 🎨 Discord Multi-Image Display Options

### Option 1: Single Embed with Multiple Images (Up to 4)

Discord doesn't support multiple images in a single embed, but you can send multiple embeds in one message:

```typescript
async postToDiscord(item: FeedItem) {
  const channel = this.client.channels.cache.get(this.targetChannelId) as TextChannel

  // Take up to 4 images for display
  const displayImages = item.images.slice(0, 4)

  if (displayImages.length === 0) {
    // No images - just post text embed
    const embed = new EmbedBuilder()
      .setTitle(item.title)
      .setURL(item.section_url)
      .setDescription(`By ${item.creator.display_name} • ${item.category.name}`)
      .setColor(this.getCategoryColor(item.category.slug))
      .setFooter({ text: `${item.view_count} views` })
      .setTimestamp(new Date(item.published_at))

    await channel.send({ embeds: [embed] })
  } else if (displayImages.length === 1) {
    // Single image - use normal embed
    const embed = new EmbedBuilder()
      .setTitle(item.title)
      .setURL(item.section_url)
      .setImage(displayImages[0])
      .setAuthor({
        name: item.creator.display_name,
        iconURL: item.creator.avatar_url || undefined,
      })
      .addFields(
        { name: '📁 Category', value: item.category.name, inline: true },
        { name: '👁️ Views', value: item.view_count.toString(), inline: true },
        { name: '🖼️ Images', value: item.image_count.toString(), inline: true }
      )
      .setColor(this.getCategoryColor(item.category.slug))
      .setTimestamp(new Date(item.published_at))

    await channel.send({ embeds: [embed] })
  } else {
    // Multiple images - send multiple embeds (up to 4)
    const embeds: EmbedBuilder[] = []

    // First embed with title and metadata
    const mainEmbed = new EmbedBuilder()
      .setTitle(item.title)
      .setURL(item.section_url)
      .setImage(displayImages[0])
      .setAuthor({
        name: item.creator.display_name,
        iconURL: item.creator.avatar_url || undefined,
      })
      .addFields(
        { name: '📁 Category', value: item.category.name, inline: true },
        { name: '👁️ Views', value: item.view_count.toString(), inline: true },
        { name: '🖼️ Images', value: `${item.image_count} images`, inline: true }
      )
      .setColor(this.getCategoryColor(item.category.slug))
      .setTimestamp(new Date(item.published_at))
      .setFooter({ 
        text: displayImages.length < item.image_count 
          ? `Showing ${displayImages.length} of ${item.image_count} images`
          : 'Rheirs Collection'
      })

    embeds.push(mainEmbed)

    // Additional image embeds (up to 3 more, for total of 4)
    for (let i = 1; i < Math.min(displayImages.length, 4); i++) {
      const imageEmbed = new EmbedBuilder()
        .setURL(item.section_url)
        .setImage(displayImages[i])
        .setColor(this.getCategoryColor(item.category.slug))

      embeds.push(imageEmbed)
    }

    await channel.send({ embeds })
  }
}
```

---

### Option 2: Image Collage (Like List View)

If you want a single image showing multiple images (like the list view), you'd need to generate a collage server-side or use a service. This is more complex.

**Pros**: Single embed, shows multiple images at once  
**Cons**: Requires image processing, slower

---

### Option 3: Simple Approach (Recommended)

Just show the first image + indicate total count:

```typescript
async postToDiscord(item: FeedItem) {
  const channel = this.client.channels.cache.get(this.targetChannelId) as TextChannel

  const embed = new EmbedBuilder()
    .setTitle(item.title)
    .setURL(item.section_url)
    .setImage(item.thumbnail_url) // First image
    .setAuthor({
      name: item.creator.display_name,
      iconURL: item.creator.avatar_url || undefined,
    })
    .setDescription(
      item.image_count > 1 
        ? `📸 Collection of ${item.image_count} images` 
        : undefined
    )
    .addFields(
      { name: '📁 Category', value: item.category.name, inline: true },
      { name: '👁️ Views', value: item.view_count.toString(), inline: true }
    )
    .setColor(this.getCategoryColor(item.category.slug))
    .setFooter({ 
      text: item.image_count > 1 
        ? `+${item.image_count - 1} more images - Click to view all`
        : 'Rheirs Collection'
    })
    .setTimestamp(new Date(item.published_at))

  await channel.send({ embeds: [embed] })
}
```

---

## 🎯 Recommended Approach

**Use Option 3 (Simple Approach)** with a note about total images. This:
- ✅ Fast and simple
- ✅ One embed per post (clean)
- ✅ Shows image count to indicate more content
- ✅ Users click through to see all images on Rheirs

Then optionally upgrade to **Option 1** (multiple embeds) for sections with 2-4 images.

---

## 📝 Complete Example

```typescript
export class RheirsPlugin {
  // ... existing code ...

  private async postToDiscord(item: FeedItem) {
    const channel = this.client.channels.cache.get(this.targetChannelId) as TextChannel

    if (!channel) return

    // NSFW check
    if (item.is_nsfw && !channel.nsfw) {
      console.log(`[Rheirs] Skipping NSFW content`)
      return
    }

    // Decide embed strategy based on image count
    if (item.images.length <= 1) {
      await this.sendSingleImageEmbed(channel, item)
    } else if (item.images.length <= 4) {
      await this.sendMultiImageEmbed(channel, item)
    } else {
      // Many images - show first one + count
      await this.sendCollectionEmbed(channel, item)
    }
  }

  private async sendSingleImageEmbed(channel: TextChannel, item: FeedItem) {
    const embed = new EmbedBuilder()
      .setTitle(item.title)
      .setURL(item.section_url)
      .setImage(item.thumbnail_url)
      .setAuthor({
        name: item.creator.display_name,
        iconURL: item.creator.avatar_url || undefined,
        url: `https://rheirs.app/${item.creator.username}`,
      })
      .addFields(
        { name: '📁 Category', value: item.category.name, inline: true },
        { name: '👁️ Views', value: item.view_count.toString(), inline: true }
      )
      .setColor(this.getCategoryColor(item.category.slug))
      .setTimestamp(new Date(item.published_at))
      .setFooter({ text: 'Rheirs Collection' })

    await channel.send({ embeds: [embed] })
  }

  private async sendMultiImageEmbed(channel: TextChannel, item: FeedItem) {
    // Send up to 4 images in separate embeds
    const embeds: EmbedBuilder[] = []
    const displayImages = item.images.slice(0, 4)

    // Main embed with first image
    const mainEmbed = new EmbedBuilder()
      .setTitle(item.title)
      .setURL(item.section_url)
      .setImage(displayImages[0])
      .setAuthor({
        name: item.creator.display_name,
        iconURL: item.creator.avatar_url || undefined,
      })
      .addFields(
        { name: '📁 Category', value: item.category.name, inline: true },
        { name: '👁️ Views', value: item.view_count.toString(), inline: true },
        { name: '🖼️ Images', value: item.image_count.toString(), inline: true }
      )
      .setColor(this.getCategoryColor(item.category.slug))
      .setTimestamp(new Date(item.published_at))

    embeds.push(mainEmbed)

    // Additional images (no metadata, just images)
    for (let i = 1; i < displayImages.length; i++) {
      const imageEmbed = new EmbedBuilder()
        .setURL(item.section_url)
        .setImage(displayImages[i])
        .setColor(this.getCategoryColor(item.category.slug))

      embeds.push(imageEmbed)
    }

    await channel.send({ embeds })
  }

  private async sendCollectionEmbed(channel: TextChannel, item: FeedItem) {
    const embed = new EmbedBuilder()
      .setTitle(item.title)
      .setURL(item.section_url)
      .setImage(item.thumbnail_url)
      .setAuthor({
        name: item.creator.display_name,
        iconURL: item.creator.avatar_url || undefined,
      })
      .setDescription(`📸 Collection of ${item.image_count} images`)
      .addFields(
        { name: '📁 Category', value: item.category.name, inline: true },
        { name: '👁️ Views', value: item.view_count.toString(), inline: true }
      )
      .setColor(this.getCategoryColor(item.category.slug))
      .setFooter({ text: `+${item.image_count - 1} more images - Click to view all` })
      .setTimestamp(new Date(item.published_at))

    await channel.send({ embeds: [embed] })
  }
}
```

---

## 🎨 Result Examples

### Single Image
```
┌─────────────────────────────────────┐
│ My Art Piece                         │
│ by Artist Name                       │
│ [Large Image]                        │
│ 📁 Art  •  👁️ 42 views              │
└─────────────────────────────────────┘
```

### 2-4 Images (Multi-Embed)
```
┌─────────────────────────────────────┐
│ My Collection                        │
│ by Artist Name                       │
│ [Image 1]                            │
│ 📁 Art  •  👁️ 42  •  🖼️ 3 images   │
└─────────────────────────────────────┘
┌─────────────────────────────────────┐
│ [Image 2]                            │
└─────────────────────────────────────┘
┌─────────────────────────────────────┐
│ [Image 3]                            │
└─────────────────────────────────────┘
```

### Many Images (Collection)
```
┌─────────────────────────────────────┐
│ My Big Collection                    │
│ by Artist Name                       │
│ 📸 Collection of 25 images           │
│ [First Image]                        │
│ 📁 Art  •  👁️ 42 views              │
│ +24 more images - Click to view all  │
└─────────────────────────────────────┘
```

---

## 🔗 API Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `thumbnail_url` | string | First image (for backwards compatibility) |
| `images` | string[] | All images from gallery/image/carousel blocks |
| `image_count` | number | Total number of images |

---

## 📚 Related Docs

- [Discord Bot Integration Guide](./DISCORD_BOT_INTEGRATION.md)
- [Feed API Documentation](../features/FEED_API.md)

---

Last updated: July 29, 2026
