import { NextResponse } from 'next/server'
import { getSupabaseServerClient } from '@/shared/lib/supabase-server'
import { checkRateLimit, getClientIP } from '@/shared/lib/rate-limit'
import { embedFor, type MusicTrack } from '@/shared/lib/music'

/**
 * GET /api/music?q=words  -> songs from the iTunes Search API
 * GET /api/music?q=link   -> title and artwork for a Spotify or SoundCloud link
 * Only fixed hosts are ever requested; the pasted link is passed to them as a parameter.
 */
export async function GET(request: Request) {
  const limit = checkRateLimit(`music:${getClientIP(request)}`, { limit: 30, windowMs: 60_000 })
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many searches. Wait a minute and try again.' }, { status: 429, headers: limit.headers })
  }

  const supabase = await getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in to search for music.' }, { status: 401 })

  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 300)
  if (q.length < 2) return NextResponse.json({ tracks: [] })

  try {
    if (/^https?:\/\//i.test(q)) {
      const embed = embedFor(q)
      if (!embed) {
        return NextResponse.json({ error: 'Paste a full Spotify or SoundCloud link to a song, album or playlist.' }, { status: 400 })
      }
      const endpoint = embed.provider === 'spotify'
        ? `https://open.spotify.com/oembed?url=${encodeURIComponent(q)}`
        : `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(q)}`
      const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } })
      if (!res.ok) return NextResponse.json({ error: 'That link could not be opened. Check that it is public.' }, { status: 404 })
      const info = await res.json()
      const track: MusicTrack = {
        provider: embed.provider,
        url: q,
        title: String(info.title || 'Untitled').slice(0, 100),
        artist: info.author_name ? String(info.author_name).slice(0, 100) : undefined,
        artworkUrl: typeof info.thumbnail_url === 'string' ? info.thumbnail_url : undefined,
      }
      return NextResponse.json({ tracks: [track] })
    }

    const res = await fetch(
      `https://itunes.apple.com/search?media=music&entity=song&limit=8&term=${encodeURIComponent(q)}`,
      { signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } }
    )
    if (!res.ok) throw new Error(`iTunes ${res.status}`)
    const data = await res.json()
    const tracks: MusicTrack[] = (data.results || [])
      .filter((r: any) => r.previewUrl && r.trackViewUrl)
      .map((r: any) => ({
        provider: 'apple' as const,
        url: r.trackViewUrl,
        title: String(r.trackName).slice(0, 100),
        artist: String(r.artistName || '').slice(0, 100),
        artworkUrl: r.artworkUrl100?.replace('100x100', '300x300'),
        previewUrl: r.previewUrl,
      }))
    return NextResponse.json({ tracks })
  } catch (error) {
    console.error('[music] lookup failed', error)
    return NextResponse.json({ error: 'Music search is unavailable right now. Try again shortly.' }, { status: 502 })
  }
}
