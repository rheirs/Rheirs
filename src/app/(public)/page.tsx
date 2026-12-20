import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { LANDING, SITE_DESCRIPTION, SITE_TITLE } from '@/shared/constants/site-copy'
import AuthRedirect from '@/shared/components/AuthRedirect'

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
}

/**
 * Pixel-art inspired landing page with Minecraft aesthetic
 * Features retro styling, dithered effects, and blocky UI elements
 */
export default function HomePage() {
  return (
    <>
      <AuthRedirect />

      <main className="min-h-screen bg-black text-white pixel-page">
        {/* Hero Section with Minecraft Background */}
        <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
          {/* Background Image with Dither Effect */}
          <div className="absolute inset-0 z-0">
            <Image
              src="/2026-07-20_15.31.01.png"
              alt="Minecraft landscape"
              fill
              className="object-cover opacity-40 pixel-dither"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black"></div>
          </div>

          {/* Hero Content */}
          <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
            <h1 className="pixel-font text-6xl sm:text-7xl md:text-8xl font-bold mb-6 text-shadow-pixel leading-tight">
              {LANDING.hero.headline}
            </h1>
            <p className="text-xl sm:text-2xl mb-10 text-gray-300 pixel-text-shadow max-w-2xl mx-auto">
              {LANDING.hero.subline}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/signup" className="pixel-button pixel-button-primary">
                <span className="pixel-font text-xl">{LANDING.hero.primary}</span>
              </Link>
              <Link href="/creators" className="pixel-button pixel-button-secondary">
                <span className="pixel-font text-xl">{LANDING.hero.secondary}</span>
              </Link>
            </div>
          </div>

          {/* Animated Pixels Border (bottom) */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent pixelated"></div>
        </section>

        {/* Values Section with Pixel Boxes */}
        <section className="py-20 border-t-4 border-amber-600/30 pixel-border-top">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-8">
              {LANDING.values.map((value, i) => (
                <div
                  key={value.title}
                  className="pixel-card group hover:scale-105 transition-transform duration-200"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <div className="pixel-card-inner p-8">
                    <div className="w-16 h-16 mb-4 bg-gradient-to-br from-amber-400 to-orange-600 pixel-box flex items-center justify-center">
                      <span className="text-3xl">{['📦', '🔒', '🎯'][i]}</span>
                    </div>
                    <h2 className="pixel-font text-2xl mb-3 text-amber-200">{value.title}</h2>
                    <p className="text-gray-400 leading-relaxed">{value.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works - Pixel Steps */}
        <section className="py-20 border-t-4 border-amber-600/30">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="pixel-font text-4xl md:text-5xl text-center mb-16 text-amber-100">
              {LANDING.steps.title}
            </h2>
            <div className="grid md:grid-cols-3 gap-10">
              {LANDING.steps.items.map((step, i) => (
                <div key={step.title} className="relative">
                  {/* Pixel Number Badge */}
                  <div className="absolute -top-6 -left-2 w-16 h-16 pixel-box bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center pixel-number-shake">
                    <span className="pixel-font text-3xl text-black font-bold">{i + 1}</span>
                  </div>
                  
                  <div className="pixel-card ml-8 mt-8 p-6 h-full">
                    <h3 className="pixel-font text-xl mb-3 text-amber-200">{step.title}</h3>
                    <p className="text-gray-400 leading-relaxed">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section - Pixel Accordions */}
        <section className="py-20 border-t-4 border-amber-600/30">
          <div className="max-w-3xl mx-auto px-6">
            <h2 className="pixel-font text-4xl md:text-5xl text-center mb-12 text-amber-100">
              {LANDING.faq.title}
            </h2>
            <div className="space-y-4">
              {LANDING.faq.items.map((item, i) => (
                <details key={item.q} className="pixel-card group" style={{ animationDelay: `${i * 50}ms` }}>
                  <summary className="cursor-pointer p-6 pixel-font text-lg text-white hover:text-amber-200 transition-colors flex justify-between items-center [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="text-3xl text-amber-400 group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <div className="px-6 pb-6 text-gray-400 leading-relaxed border-t-2 border-amber-600/20 pt-4">
                    <p>{item.a}</p>
                    {'link' in item && item.link && (
                      <Link href={item.link.href} className="inline-block mt-3 text-amber-300 hover:text-amber-100 underline pixel-font">
                        {item.link.label} →
                      </Link>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section with Pixel Animation */}
        <section className="py-32 border-t-4 border-amber-600/30 relative overflow-hidden">
          {/* Pixel Rain Effect */}
          <div className="absolute inset-0 opacity-10 pixel-rain"></div>
          
          <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
            <h2 className="pixel-font text-5xl md:text-6xl font-bold mb-6 text-amber-100 pixel-glow">
              {LANDING.closing.title}
            </h2>
            <p className="text-2xl mb-10 text-gray-300 pixel-text-shadow">
              {LANDING.closing.subline}
            </p>
            <Link href="/signup" className="pixel-button pixel-button-primary pixel-button-large">
              <span className="pixel-font text-2xl">{LANDING.closing.primary}</span>
            </Link>
          </div>
        </section>
      </main>

      {/* Pixel Footer */}
      <footer className="border-t-4 border-amber-600/50 bg-black/90">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="pixel-font text-gray-500 text-lg">
              © {new Date().getFullYear()} RHEIRS
            </div>
            <nav className="flex flex-wrap gap-6 pixel-font text-lg">
              {[
                { href: '/creators', label: 'Profiles' },
                { href: '/terms', label: 'Terms' },
                { href: '/terms#privacy', label: 'Privacy' },
                { href: '/login', label: 'Log in' },
                { href: '/signup', label: 'Sign up' },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-gray-400 hover:text-amber-300 transition-colors pixel-hover"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');

        :global(.pixel-font) {
          font-family: 'Press Start 2P', 'Courier New', monospace;
          text-rendering: optimizeSpeed;
          image-rendering: pixelated;
          -webkit-font-smoothing: none;
          -moz-osx-font-smoothing: grayscale;
        }

        :global(.pixel-dither) {
          filter: contrast(1.1) saturate(0.9);
          image-rendering: pixelated;
        }

        :global(.text-shadow-pixel) {
          text-shadow: 4px 4px 0px rgba(0, 0, 0, 0.8),
                       0 0 20px rgba(251, 191, 36, 0.5);
        }

        :global(.pixel-text-shadow) {
          text-shadow: 2px 2px 0px rgba(0, 0, 0, 0.8);
        }

        :global(.pixel-button) {
          position: relative;
          display: inline-block;
          padding: 1rem 2.5rem;
          border: 4px solid;
          transition: all 0.1s;
          text-decoration: none;
          image-rendering: pixelated;
          box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.8);
        }

        :global(.pixel-button:hover) {
          transform: translate(2px, 2px);
          box-shadow: 2px 2px 0px rgba(0, 0, 0, 0.8);
        }

        :global(.pixel-button:active) {
          transform: translate(4px, 4px);
          box-shadow: 0px 0px 0px rgba(0, 0, 0, 0.8);
        }

        :global(.pixel-button-primary) {
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
          border-color: #d97706;
          color: #000;
        }

        :global(.pixel-button-secondary) {
          background: transparent;
          border-color: #78716c;
          color: #fff;
        }

        :global(.pixel-button-secondary:hover) {
          border-color: #fbbf24;
          background: rgba(251, 191, 36, 0.1);
        }

        :global(.pixel-button-large) {
          padding: 1.5rem 3.5rem;
          border-width: 6px;
          box-shadow: 6px 6px 0px rgba(0, 0, 0, 0.8);
        }

        :global(.pixel-card) {
          background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%);
          border: 3px solid #3f3f3f;
          box-shadow: 4px 4px 0px rgba(0, 0, 0, 0.6);
          transition: all 0.2s;
          image-rendering: pixelated;
        }

        :global(.pixel-card:hover) {
          border-color: #fbbf24;
          box-shadow: 6px 6px 0px rgba(251, 191, 36, 0.3);
        }

        :global(.pixel-box) {
          border: 3px solid #000;
          box-shadow: inset 2px 2px 0px rgba(255, 255, 255, 0.3),
                      inset -2px -2px 0px rgba(0, 0, 0, 0.5);
          image-rendering: pixelated;
        }

        :global(.pixel-glow) {
          animation: pixel-glow 2s ease-in-out infinite;
        }

        @keyframes pixel-glow {
          0%, 100% {
            text-shadow: 4px 4px 0px rgba(0, 0, 0, 0.8),
                         0 0 20px rgba(251, 191, 36, 0.5);
          }
          50% {
            text-shadow: 4px 4px 0px rgba(0, 0, 0, 0.8),
                         0 0 30px rgba(251, 191, 36, 0.8);
          }
        }

        :global(.pixel-number-shake) {
          animation: pixel-shake 0.5s ease-in-out;
        }

        @keyframes pixel-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
      `}</style>
    </>
  )
}
