// Section zip download reads images with fetch(), so their hosts must be in connect-src
const r2Domain = (process.env.NEXT_PUBLIC_R2_DOMAIN || '').replace(/\/+$/, '')
const imageHosts = [
  r2Domain && (/^https?:\/\//i.test(r2Domain) ? r2Domain : `https://${r2Domain}`),
  'https://res.cloudinary.com',
].filter(Boolean).join(' ')

const nextConfig = {
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async redirects() {
    // Old koregous and Roomlet addresses forward to the same path on Rheirs, so shared links,
    // bookmarks and search results keep working. This only matches when the request
    // arrives on one of the old hosts, so it does nothing on the Rheirs domain.
    // Add the old domain to this Vercel project (Settings > Domains) so requests reach it.
    const target = process.env.REDIRECT_TARGET_ORIGIN || 'https://rheirs.vercel.app'
    // Set REDIRECT_OLD_HOSTS=off to keep the old address serving the site for now.
    const configured = process.env.REDIRECT_OLD_HOSTS ?? 'koregous.vercel.app,roomlet.vercel.app'
    const oldHosts =
      configured.trim().toLowerCase() === 'off'
        ? []
        : configured
            .split(',')
            .map((host) => host.trim())
            .filter(Boolean)

    return oldHosts.map((host) => ({
      source: '/:path*',
      has: [{ type: 'host', value: host }],
      destination: `${target}/:path*`,
      permanent: true,
    }))
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*', // Allow all origins for API routes - authentication still required
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization, X-Requested-With',
          },
          {
            key: 'Access-Control-Max-Age',
            value: '86400',
          },
          {
            key: 'Access-Control-Allow-Credentials',
            value: 'true',
          },
        ],
      },
      {
        // Security headers for all routes EXCEPT embed
        source: '/((?!embed).*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          // Content Security Policy
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live https://challenges.cloudflare.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https: blob:",
              "font-src 'self' data:",
              `connect-src 'self' https://*.supabase.co https://vercel.live wss://*.supabase.co https://*.r2.cloudflarestorage.com https://challenges.cloudflare.com ${imageHosts}`,
              "media-src 'self' https: blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              // Without frame-src the browser falls back to default-src 'self' and blocks every
              // embed block. https: only; embeds are further sandboxed in EmbedBlock.
              "frame-src https:",
              "frame-ancestors 'self'",
              "upgrade-insecure-requests",
            ].join('; '),
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
      {
        // Allow embed routes to be displayed in iframes from ANY origin
        // This MUST come after the general security headers
        source: '/embed/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors *",
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
