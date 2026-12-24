// Existing types
export type BackgroundSlideType = 'video' | 'gif' | 'image'

export interface BackgroundSlide {
  url: string
  type: BackgroundSlideType
  size: number // bytes (0 = unknown, e.g. backfilled legacy backgrounds)
}

export interface Profile {
  id: string
  user_id: string // Auth user ID - different from profiles.id
  username: string
  username_changed_at?: string | null
  display_name?: string | null
  bio?: string | null
  avatar_url?: string | null
  banner_url?: string | null
  theme?: string
  bookmarks_public?: boolean
  created_at: string
  updated_at: string
  is_premium?: boolean
  is_admin?: boolean
  subscription_status?: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete'
  subscription_start_date?: string | null
  is_nsfw?: boolean // Profile-wide NSFW flag
  labels?: string[] // Profile labels (max 5), describe the person not the content
  listing_status?: 'listed' | 'unlisted' // Admin-controlled; unlisted hides from Profiles page, label pages and sitemap
  unlisted_at?: string | null
  unlisted_by?: string | null
  unlisted_reason?: string | null
  email_confirmed?: boolean // Synced from auth (migration 053)
  show_view_count_public?: boolean // Owner choice: let visitors see view counts (default off)
  show_bookmark_count_owner?: boolean // Owner choice: show me bookmark counts (default on)
  // Premium background fields
  profile_background_url?: string | null
  profile_background_type?: 'video' | 'gif' | 'image' | null
  background_is_nsfw?: boolean
  profile_background_poster_url?: string | null
  // Slideshow: ordered list (max 5). Slide #1 is mirrored into profile_background_url/_type
  profile_background_slides?: BackgroundSlide[]
  profile_background_interval_seconds?: number
  // Profile music (migration 054). Shown at the top of Home; hidden when music_url is empty.
  music_url?: string | null
  music_title?: string | null
  music_artist?: string | null
  music_cover_url?: string | null
}

export interface Section {
  /** Set by the database when the item count grows (migration 059). */
  items_added_at?: string | null
  id: string
  profile_id: string
  title: string
  blocks: Block[]
  position: number
  visible: boolean
  created_at: string
  updated_at: string
  view_count?: number
  last_viewed_at?: string | null
  is_nsfw?: boolean
  tags?: Tag[]
  admin_notes?: string | null
  profile_category_id?: string | null // Owner-named category this section sits in (migration 055)
}

/** An owner-named folder for sections (migration 055). Not the old site-wide categories. */
export interface ProfileCategory {
  id: string
  profile_id: string
  name: string
  position: number
  created_at?: string
}

/**
 * "Require a code" on a block (migration 057).
 * In the owner's editor a locked block carries its real content plus this lock.
 * Everywhere else (public pages, OG images, RSS, embeds) a locked block arrives as a
 * placeholder: `locked: true`, empty content, no code. The real content is only
 * released by /api/blocks/unlock when the right code is entered.
 */
export interface BlockLock {
  enabled: boolean
  /** Plaintext code, only while the owner is typing it; the database stores a hash. */
  code?: string
  /** Editor only: a code is already stored for this block. */
  hasCode?: boolean
  /** Optional hint shown to visitors above the code field. */
  label?: string
}

export interface Block {
  id: string
  type: BlockType
  content: BlockContent
  position: number
  /** Placeholder marker set by the database for locked blocks. */
  locked?: boolean
  lock?: BlockLock
}

export type BlockType =
  | 'text'
  | 'image'
  | 'gallery'
  | 'carousel'
  | 'quote'
  | 'divider'
  | 'links'
  | 'audio'
  | 'music'
  | 'thoughts'
  | 'embed'
  | 'guestbook'

export interface BlockContent {
  text?: string

  // Guestbook block (migration 058). The notes themselves live in guestbook_notes, not here.
  guestbookPrompt?: string
  /** Show notes at once. Off (the default) means the owner approves each note first. */
  guestbookAutoApprove?: boolean

  image?: {
    url: string
    caption?: string
    alt?: string
  }

  // Gallery block
  images?: Array<{
    url: string
    caption?: string
    altText?: string
  }>
  columns?: 2 | 3 | 4
  aspectRatio?: 'auto' | '1/1' | '3/2' | '16/9' | '4/3' | string
  sortOrder?: 'newest' | 'oldest' | 'custom'

  showDots?: boolean
  carouselAutoPlay?: boolean
  autoPlay?: boolean
  interval?: number

  quote?: string
  author?: string
  quoteStyle?: 'minimal' | 'boxed' | 'accent' | 'card'

  dividerStyle?: 'line' | 'dashed' | 'double' | 'dots' | 'stars' | 'wave' | 'gradient'
  spacing?: 'small' | 'medium' | 'large'

  links?: Array<{
    title: string
    url: string
    icon?: string
    iconUrl?: string
  }>

  // Music block: songs from streaming services (see shared/lib/music)
  tracks?: import('./music').MusicTrack[]

  // Thoughts block: short dated posts
  thoughts?: Array<{ id: string; text: string; createdAt: string; editedAt?: string }>

  audioUrl?: string
  audioTitle?: string
  audioArtist?: string
  audioCoverUrl?: string
  audioAutoPlay?: boolean
  loop?: boolean
  volume?: number

  embedUrl?: string
  embedType?: 'youtube' | 'spotify' | 'twitter' | 'vimeo' | 'soundcloud' | 'codepen' | 'roomlet' | 'generic'
  embedHtml?: string // For custom iframe HTML
  height?: number // Custom height in pixels
}

export interface PublishedSection {
  id: string
  title: string
  blocks: Block[]
  view_count: number
  published_at: string
  updated_at?: string
  is_nsfw: boolean
  creator: {
    username: string
    display_name?: string
    avatar_url?: string
  }
}

export interface Report {
  id: string
  section_id: string
  reporter_user_id?: string
  reporter_ip?: string
  reason: 'spam' | 'harassment' | 'adult_content' | 'violence' | 'copyright'
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed'
  admin_notes?: string
  created_at: string
  resolved_at?: string
}

export interface Tag {
  id: string
  name: string
  slug: string
  description?: string
  usage_count?: number
  created_at?: string
}

// Featured Rotation types
export type RotationMode = 'time-based' | 'manual' | 'hybrid'

export interface TimeBasedConfig {
  expiryHours: number
  fallbackToHighViews: boolean
}

export interface HybridConfig {
  viewCountWeight: number
  recencyWeight: number
  engagementWeight: number
  manualBoostMultiplier: number
}

export interface RotationConfig {
  mode: RotationMode
  timeBasedConfig?: TimeBasedConfig
  hybridConfig?: HybridConfig
}

export interface FeaturedOptions {
  limit?: number
  excludeIds?: string[]
}

