/**
 * Music from streaming services. Nothing is uploaded or stored by us:
 *  - apple: a 30-second preview found through Apple's free iTunes Search API
 *  - spotify / soundcloud: a pasted link, played in the service's own embedded player
 * Track data is user-editable JSON, so every URL is checked again before it is rendered.
 */
export type MusicProvider = 'apple' | 'spotify' | 'soundcloud'

export interface MusicTrack {
  provider: MusicProvider
  url: string
  title: string
  artist?: string
  artworkUrl?: string
  previewUrl?: string
}

function parse(url: string | undefined | null): URL | null {
  try {
    const u = new URL(url || '')
    return u.protocol === 'https:' ? u : null
  } catch {
    return null
  }
}

export const isApplePreview = (url?: string | null) => !!parse(url)?.hostname.endsWith('.apple.com')

export const isAppleLink = (url?: string | null) =>
  ['music.apple.com', 'itunes.apple.com'].includes(parse(url)?.hostname || '')

/** Official player URL for a Spotify or SoundCloud link, or null for anything else. */
export function embedFor(url?: string | null): { provider: 'spotify' | 'soundcloud'; src: string; height: number } | null {
  const u = parse(url)
  if (!u) return null

  if (u.hostname === 'open.spotify.com') {
    // Links copied outside the US often carry a locale prefix, e.g. /intl-vi/track/...
    const m = u.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist)\/([A-Za-z0-9]+)\/?$/i)
    if (!m) return null
    return {
      provider: 'spotify',
      src: `https://open.spotify.com/embed/${m[1].toLowerCase()}/${m[2]}`,
      height: m[1].toLowerCase() === 'track' ? 80 : 352,
    }
  }

  if (['soundcloud.com', 'www.soundcloud.com', 'm.soundcloud.com'].includes(u.hostname)) {
    const parts = u.pathname.split('/').filter(Boolean)
    if (parts.length < 2) return null
    const clean = `https://soundcloud.com/${parts.join('/')}`
    const isSet = parts[1] === 'sets'
    return {
      provider: 'soundcloud',
      src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(clean)}&auto_play=false&visual=false&show_comments=false`,
      height: isSet ? 352 : 120,
    }
  }

  return null
}

/**
 * The profile keeps its song in the existing music_url column. For Apple previews the store
 * link rides along after the #, which browsers ignore when fetching the audio.
 */
export function toProfileMusicUrl(track: MusicTrack): string {
  return track.provider === 'apple' ? `${track.previewUrl}#link=${encodeURIComponent(track.url)}` : track.url
}

export function appleLinkFrom(musicUrl?: string | null): string | null {
  const hash = parse(musicUrl)?.hash
  if (!hash?.startsWith('#link=')) return null
  try {
    const link = decodeURIComponent(hash.slice('#link='.length))
    return isAppleLink(link) ? link : null
  } catch {
    return null
  }
}
