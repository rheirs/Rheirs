import type { Metadata } from 'next'
import Link from 'next/link'
import { LANDING, SITE_DESCRIPTION, SITE_TITLE } from '@/shared/constants/site-copy'
import AuthRedirect from '@/shared/components/AuthRedirect'

export const metadata: Metadata = {
  // Absolute: the title already names Rheirs, so the "%s | Rheirs" template must not apply.
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
}

const primaryButton =
  'inline-flex items-center justify-center rounded-lg bg-white px-7 py-3.5 text-base font-semibold text-black outline-none transition hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black'
const secondaryButton =
  'inline-flex items-center justify-center rounded-lg border border-ink-line-strong px-7 py-3.5 text-base font-medium text-white outline-none transition hover:border-gray-400 focus-visible:ring-2 focus-visible:ring-accent'
const column = 'mx-auto max-w-3xl px-6'
const heading = 'font-serif text-3xl text-white'
const rows = 'mt-8 divide-y divide-ink-line border-y border-ink-line'
const footerLink = 'text-gray-400 outline-none transition hover:text-white focus-visible:text-white focus-visible:underline'

/** The card stack from the share banner, drawn in CSS so it stays sharp at any size. */
function ArchiveStack() {
  const bar = 'block h-2 rounded-sm'
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-sm select-none">
      <div className="overflow-hidden rounded-xl border border-white/40 bg-black shadow-[7px_7px_0_#555]">
        <div className="p-5">
          <div className="flex items-center gap-4">
            <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#3b3f44]">
              <span className="absolute left-1/2 top-3 h-6 w-6 -translate-x-1/2 rounded-full bg-gray-400" />
              <span className="absolute -bottom-2 left-1/2 h-7 w-11 -translate-x-1/2 rounded-full bg-gray-400" />
            </span>
            <span className="flex-1 space-y-2">
              <span className={`${bar} w-4/5 bg-[#262626]`} />
              <span className={`${bar} w-3/5 bg-[#171717]`} />
              <span className="inline-block rounded bg-[#142255] px-4 py-0.5 text-xs text-[#8fb4ff]">@you</span>
            </span>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-6 border-t border-white/5 pt-4">
            {[0, 1, 2].map((i) => (
              <span key={i} className="space-y-2">
                <span className={`${bar} w-2/3 bg-[#2e2e2e]`} />
                <span className={`${bar} bg-[#1c1c1c]`} />
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between bg-[#1c1c1c] px-5 py-2">
          <span className="h-4 w-14 bg-[repeating-linear-gradient(90deg,#777_0_2px,transparent_2px_4px,#777_4px_5px,transparent_5px_8px)]" />
          <span className="font-mono text-xs italic text-gray-300">yours to keep.</span>
        </div>
      </div>
      <div className="relative ml-4 mt-6 h-24 rounded-xl bg-[#877865] p-5">
        <span className={`${bar} w-1/3 bg-white/25`} />
        <span className={`${bar} mt-2 w-1/4 bg-[#2a1c18]`} />
        <span className="absolute right-1/3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-[#14110f]" />
      </div>
      <div className="ml-8 mt-4 h-16 rounded-xl bg-[#1657a8] p-5">
        <span className={`${bar} w-1/4 bg-white/15`} />
      </div>
    </div>
  )
}

/**
 * Landing page (see "Rheirs Landing Page Plan"). Fully static and SFW: it
 * makes no database query and shows no real profiles, so no NSFW profile, section
 * or link can reach it. The only client code is the logged-in redirect. Real profiles are one click away via "Browse profiles".
 */
export default function HomePage() {
  return (
    <>
      {/* Logged-in visitors go to the Profiles page */}
      <AuthRedirect />

      <main className="min-h-screen text-white">
        <section className="mx-auto grid max-w-5xl items-center gap-16 px-6 pb-28 pt-20 md:grid-cols-2 md:pt-28">
          <div>
            <p className="inline-block border-b border-[#1657a8] pb-2 font-serif text-sm uppercase tracking-wide text-[#4a8fe0]">
              Personal archive
            </p>
            <h1 className="mt-6">
              <span className="block font-handwriting text-[clamp(5rem,15vw,9rem)] leading-none text-white">Rheirs</span>
              <span className="sr-only">: {LANDING.hero.headline}</span>
            </h1>
            <p className="mt-3 text-xl text-white">{LANDING.hero.tagline}</p>
            <p className="mt-4 max-w-md leading-relaxed text-gray-400">{LANDING.hero.subline}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className={primaryButton}>{LANDING.hero.primary}</Link>
              <Link href="/creators" className={secondaryButton}>{LANDING.hero.secondary}</Link>
            </div>
          </div>
          <ArchiveStack />
        </section>

        <section className="border-t border-ink-line">
          <div className={`${column} py-20`}>
            <h2 className={heading}>{LANDING.steps.title}</h2>
            <ol className={rows}>
              {LANDING.steps.items.map((step, i) => (
                <li key={step.title} className="flex gap-6 py-6">
                  <span aria-hidden="true" className="w-4 font-serif text-lg text-accent">{i + 1}</span>
                  <div>
                    <h3 className="text-lg font-medium text-white">{step.title}</h3>
                    <p className="mt-2 leading-relaxed text-gray-400">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section>
          <div className={`${column} pb-20`}>
            <h2 className={heading}>What you get</h2>
            <dl className={rows}>
              {LANDING.values.map((value) => (
                <div key={value.title} className="grid gap-2 py-6 sm:grid-cols-[14rem_1fr] sm:gap-6">
                  <dt className="text-lg font-medium text-white">{value.title}</dt>
                  <dd className="leading-relaxed text-gray-400">{value.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* FAQ: native details/summary, no JavaScript */}
        <section className="border-t border-ink-line">
          <div className="mx-auto max-w-3xl px-6 pb-20">
            <h2 className="font-serif text-3xl text-white">{LANDING.faq.title}</h2>
            <div className="mt-8 divide-y divide-ink-line border-y border-ink-line">
              {LANDING.faq.items.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium text-white outline-none focus-visible:text-accent [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span aria-hidden="true" className="text-2xl font-light text-gray-500 motion-safe:transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <div className="pb-6 pr-10 leading-relaxed text-gray-400">
                    <p>{item.a}</p>
                    {'link' in item && item.link && (
                      <Link href={item.link.href} className="mt-3 inline-block text-gray-200 underline underline-offset-4 hover:text-white">
                        {item.link.label}
                      </Link>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="border-t border-ink-line">
          <div className={`${column} py-24`}>
            <h2 className="font-serif text-3xl text-white">{LANDING.closing.title}</h2>
            <p className="mt-4 text-lg text-gray-400">{LANDING.closing.subline}</p>
            <Link href="/signup" className={`${primaryButton} mt-8`}>
              {LANDING.closing.primary}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-line bg-black">
        <div className={`${column} flex flex-col gap-4 py-8 text-sm md:flex-row md:items-center md:justify-between`}>
          <p className="text-gray-500">© {new Date().getFullYear()} Rheirs</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/creators" className={footerLink}>Profiles</Link>
            <Link href="/terms" className={footerLink}>Terms</Link>
            <Link href="/login" className={footerLink}>Log in</Link>
            <Link href="/signup" className={footerLink}>Sign up</Link>
          </nav>
        </div>
      </footer>
    </>
  )
}
