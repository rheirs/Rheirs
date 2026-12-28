import { ImageResponse } from 'next/og'
import { DEFAULT_THEME, themeVars, toTheme } from './theme'

/** Share image drawn from the page title and the owner's theme, for pages without a picture. */
export function themeCard(title: string, name: string, profile: { theme_from?: string; theme_to?: string } | null) {
  const theme = toTheme(profile?.theme_from, profile?.theme_to) || DEFAULT_THEME
  const vars = themeVars(theme)
  const rgb = (key: string) => `rgb(${vars[key].split(' ').join(',')})`
  const heading = title.length > 90 ? `${title.slice(0, 89)}…` : title

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 80, color: '#fff', background: `linear-gradient(135deg, ${rgb('--tile-from')}, ${rgb('--tile-to')})` }}>
        <div style={{ display: 'flex', width: 120, height: 8, background: rgb('--accent') }} />
        <div style={{ display: 'flex', fontSize: heading.length > 40 ? 64 : 84, lineHeight: 1.15 }}>{heading}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, color: '#d1d5db' }}>
          <div style={{ display: 'flex' }}>{name}</div>
          <div style={{ display: 'flex' }}>Rheirs</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  )
}
