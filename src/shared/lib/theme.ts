/**
 * Per-account colour theme: two hex colours. Everything else is derived from them.
 * Surfaces are mixed heavily towards black, so white text stays readable whatever is picked.
 */
export interface Theme {
  from: string
  to: string
}

export const DEFAULT_THEME: Theme = { from: '#000000', to: '#111111' }

/** The default is set by hand: neutral black surfaces, with dark blue and white for details. */
const DEFAULT_VARS = {
  '--surface': '0 0 0',
  '--raised': '15 15 15',
  '--field': '24 24 24',
  '--line': '42 42 42',
  '--line-strong': '61 61 61',
  '--page-top': '0 0 0',
  '--page-bottom': '17 17 17',
  '--tile-from': '10 10 14',
  '--tile-to': '39 57 125',
  '--accent': '124 156 255',
  '--muted': '156 163 175',
  '--faint': '107 114 128',
}

export const THEME_PRESETS: Array<Theme & { name: string }> = [
  { name: 'Default black', ...DEFAULT_THEME },
  { name: 'Midnight blue', from: '#1a2150', to: '#4f73ee' },
  { name: 'Sepia', from: '#342b21', to: '#dfc6a2' },
  { name: 'Orchid', from: '#3b1d42', to: '#e0a0d8' },
  { name: 'Forest', from: '#10301f', to: '#a0dfa8' },
]

export const isHex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

/** Only validated hex values get through, because the result is written into a style tag. */
export function toTheme(from: unknown, to: unknown): Theme | null {
  return isHex(from) && isHex(to) ? { from, to } : null
}

type RGB = [number, number, number]
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB
const mix = (a: RGB, b: RGB, amount: number) => a.map((v, i) => Math.round(v * amount + b[i] * (1 - amount))) as RGB

function luminance(c: RGB) {
  const [r, g, b] = c.map((v) => {
    const x = v / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const BLACK: RGB = [0, 0, 0]
const WHITE: RGB = [255, 255, 255]

/** Darkens (or lightens) a colour in small steps until it meets the brightness limit. */
function limit(c: RGB, target: number, toward: RGB) {
  let out = c
  for (let i = 0; i < 30; i++) {
    const l = luminance(out)
    if (toward === BLACK ? l <= target : l >= target) break
    out = mix(out, toward, 0.9)
  }
  return out
}

export function themeVars(theme: Theme): Record<string, string> {
  if (theme.from === DEFAULT_THEME.from && theme.to === DEFAULT_THEME.to) return DEFAULT_VARS
  const [dark, light] = [rgb(theme.from), rgb(theme.to)].sort((a, b) => luminance(a) - luminance(b))
  const surface = limit(mix(dark, BLACK, 0.75), 0.022, BLACK)
  const vars: Record<string, RGB> = {
    '--surface': surface,
    '--raised': mix(surface, WHITE, 0.95),
    '--field': mix(surface, WHITE, 0.91),
    '--line': mix(light, mix(surface, WHITE, 0.88), 0.14),
    '--line-strong': mix(light, mix(surface, WHITE, 0.8), 0.2),
    '--page-top': limit(dark, 0.035, BLACK),
    '--page-bottom': limit(mix(light, dark, 0.65), 0.1, BLACK),
    // Secondary text is lifted so it stays readable on coloured backgrounds
    '--muted': [203, 207, 216],
    '--faint': [172, 177, 190],
    '--tile-from': limit(mix(dark, BLACK, 0.7), 0.025, BLACK),
    '--tile-to': limit(light, 0.16, BLACK),
    '--accent': limit(light, 0.35, WHITE),
  }
  return Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, v.join(' ')]))
}

export function themeCss(theme: Theme, selector = ':root') {
  return `${selector}{${Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v}`).join(';')}}`
}
