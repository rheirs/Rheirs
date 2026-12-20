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
 * Brutalist landing page with raw Minecraft texture and bold typography
 */
export default function HomePage() {
  return (
    <>
      <AuthRedirect />

      <main className="min-h-screen bg-black text-white">
        {/* Hero - Full bleed with raw Minecraft texture */}
        <section className="relative min-h-screen flex items-center border-b-8 border-amber-500">
          {/* Raw pixelated background - no blur, no fade */}
          <div className="absolute inset-0 z-0">
            <Image
              src="/2026-07-20_15.31.01.png"
              alt=""
              fill
              className="object-cover pixel-sharp opacity-20"
              priority
            />
            {/* Harsh dithered overlay pattern */}
            <div 
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='8' height='8' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h4v4H0zM4 4h4v4H4z' fill='%23000'/%3E%3C/svg%3E")`,
                backgroundSize: '8px 8px'
              }}
            />
          </div>

          <div className="container mx-auto px-6 relative z-10 max-w-7xl">
            <div className="max-w-4xl">
              {/* Massive headline - no centering */}
              <h1 className="mono-stack leading-[0.9] mb-8">
                <span className="block text-[clamp(3rem,12vw,10rem)] font-bold tracking-tighter text-white">
                  {LANDING.hero.headline.split(' ')[0]}
                </span>
                <span className="block text-[clamp(3rem,12vw,10rem)] font-bold tracking-tighter text-amber-400">
                  {LANDING.hero.headline.split(' ').slice(1).join(' ')}
                </span>
              </h1>
              
              <p className="text-[clamp(1.25rem,3vw,2rem)] leading-tight text-gray-300 mb-12 max-w-2xl font-mono">
                {LANDING.hero.subline}
              </p>

              {/* Brutal button stack - no centering */}
              <div className="flex flex-col sm:flex-row gap-0">
                <Link 
                  href="/signup" 
                  className="brutal-button brutal-button-primary text-xl sm:text-2xl font-mono uppercase"
                >
                  → {LANDING.hero.primary}
                </Link>
                <Link 
                  href="/creators" 
                  className="brutal-button brutal-button-ghost text-xl sm:text-2xl font-mono uppercase"
                >
                  {LANDING.hero.secondary}
                </Link>
              </div>
            </div>
          </div>

          {/* Scanline effect */}
          <div className="absolute inset-0 pointer-events-none opacity-5 scanlines" />
        </section>

        {/* Values - Brutal list, no cards */}
        <section className="border-b-4 border-gray-800 py-24 bg-black">
          <div className="container mx-auto px-6 max-w-7xl">
            <div className="grid lg:grid-cols-[1fr,2fr] gap-16">
              {/* Sticky title column */}
              <div className="lg:sticky lg:top-24 lg:self-start">
                <h2 className="text-6xl font-bold font-mono tracking-tight">
                  <span className="text-white">What</span>
                  <br />
                  <span className="text-amber-400">you get</span>
                </h2>
              </div>

              {/* Value list - raw, no decoration */}
              <div className="space-y-12">
                {LANDING.values.map((value, i) => (
                  <div key={value.title} className="border-l-4 border-amber-500 pl-8 hover:border-white transition-colors">
                    <h3 className="text-3xl font-bold mb-3 font-mono text-white">
                      {value.title}
                    </h3>
                    <p className="text-xl text-gray-400 leading-relaxed max-w-2xl">
                      {value.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How it works - Terminal style */}
        <section className="border-b-4 border-gray-800 py-24 bg-[#0a0a0a]">
          <div className="container mx-auto px-6 max-w-5xl">
            <h2 className="text-5xl font-bold mb-16 font-mono">
              <span className="text-amber-400">$</span> {LANDING.steps.title}
            </h2>
            
            {/* Terminal output style */}
            <div className="space-y-8 font-mono">
              {LANDING.steps.items.map((step, i) => (
                <div key={step.title} className="border border-gray-800 bg-black">
                  <div className="border-b border-gray-800 px-6 py-3 bg-gray-900 flex items-center gap-3">
                    <span className="text-amber-400 text-2xl font-bold">{i + 1}.</span>
                    <span className="text-xl font-bold text-white">{step.title}</span>
                  </div>
                  <div className="px-6 py-6">
                    <p className="text-lg text-gray-400 leading-relaxed">
                      <span className="text-amber-400">→</span> {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ - Minimal, text-focused */}
        <section className="border-b-4 border-gray-800 py-24 bg-black">
          <div className="container mx-auto px-6 max-w-4xl">
            <h2 className="text-5xl font-bold mb-16 font-mono text-amber-400">
              {LANDING.faq.title}
            </h2>
            
            <div className="space-y-8">
              {LANDING.faq.items.map((item) => (
                <details 
                  key={item.q} 
                  className="group border-l-2 border-gray-800 hover:border-amber-400 transition-colors"
                >
                  <summary className="cursor-pointer px-6 py-4 font-mono text-xl text-white hover:text-amber-400 transition-colors list-none flex justify-between items-start [&::-webkit-details-marker]:hidden">
                    <span className="pr-8">{item.q}</span>
                    <span className="text-amber-400 text-2xl group-open:rotate-45 transition-transform flex-shrink-0">+</span>
                  </summary>
                  <div className="px-6 py-4 text-gray-400 text-lg leading-relaxed border-t border-gray-900">
                    <p>{item.a}</p>
                    {'link' in item && item.link && (
                      <Link 
                        href={item.link.href} 
                        className="inline-block mt-4 text-amber-400 hover:text-white underline font-mono transition-colors"
                      >
                        → {item.link.label}
                      </Link>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA - Full bleed, maximum impact */}
        <section className="relative py-32 bg-amber-500 border-b-8 border-black overflow-hidden">
          {/* Minecraft texture overlay on CTA */}
          <div className="absolute inset-0 opacity-20">
            <Image
              src="/2026-07-20_15.31.01.png"
              alt=""
              fill
              className="object-cover pixel-sharp"
            />
          </div>
          
          <div className="container mx-auto px-6 max-w-5xl relative z-10">
            <h2 className="text-[clamp(2.5rem,8vw,6rem)] font-bold leading-[0.95] mb-8 text-black font-mono tracking-tight">
              {LANDING.closing.title}
            </h2>
            <p className="text-2xl mb-12 text-black/80 font-mono max-w-2xl leading-tight">
              {LANDING.closing.subline}
            </p>
            <Link 
              href="/signup" 
              className="brutal-button brutal-button-black text-2xl font-mono uppercase inline-block"
            >
              → {LANDING.closing.primary}
            </Link>
          </div>
        </section>
      </main>

      {/* Footer - Minimal */}
      <footer className="bg-black border-t-2 border-gray-800">
        <div className="container mx-auto px-6 py-12 max-w-7xl">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div className="font-mono text-gray-500">
              © {new Date().getFullYear()} RHEIRS
            </div>
            <nav className="flex flex-wrap gap-8 font-mono">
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
                  className="text-gray-400 hover:text-amber-400 transition-colors uppercase text-sm tracking-wide"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </>
  )
}
