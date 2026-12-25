import MailDock from '@/features/mail/MailDock'
import ViewerTheme from '@/features/theme/ViewerTheme'
import UploadVerifyGate from '@/shared/components/UploadVerifyGate'
import '@/styles/globals.css'
import type { Metadata } from 'next'
import { Caveat, Inter } from 'next/font/google'
import Navbar from '@/shared/components/Navbar'
import { ToastProvider } from '@/shared/components/Toast'
import SmoothScroll from '@/shared/components/SmoothScroll'
import { AudioPlayerProvider } from '@/shared/contexts/AudioPlayerContext'
import FloatingAudioPlayer from '@/shared/components/FloatingAudioPlayer'
import UploadProgressBar from '@/shared/components/UploadProgressBar'
import { SITE_URL } from '@/shared/lib/site-url'
import { SITE_TITLE, SITE_DESCRIPTION } from '@/shared/constants/site-copy'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
  display: 'swap',
})


export const metadata: Metadata = {
  // Template gives every page "<Page> | Rheirs". Pages whose title already
  // contains the brand (the home page) must use `title: { absolute: ... }`.
  title: {
    default: SITE_TITLE,
    template: '%s | Rheirs',
  },
  applicationName: 'Rheirs',
  description: SITE_DESCRIPTION,
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
  authors: [{ name: 'Rheirs' }],
  creator: 'Rheirs',
  publisher: 'Rheirs',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/preview-card.png`,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
    siteName: 'Rheirs',
    url: SITE_URL,
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [`${SITE_URL}/preview-card.png`],
  },
  metadataBase: new URL(SITE_URL),
}

const siteJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Rheirs',
    url: SITE_URL,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Rheirs',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
  },
]

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${caveat.variable}`}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0a0a0a" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className="font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        <ViewerTheme />
        <AudioPlayerProvider>
          <ToastProvider>
            <SmoothScroll />
            <Navbar />
            {children}
            <FloatingAudioPlayer />
            <MailDock />
            <UploadProgressBar />
            <UploadVerifyGate />
          </ToastProvider>
        </AudioPlayerProvider>
      </body>
    </html>
  )
}