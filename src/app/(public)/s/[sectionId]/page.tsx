import { getSupabaseClient } from '@/shared/lib/supabase'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import SectionPageClient from './SectionPageClient'
import { SITE_URL } from '@/shared/lib/site-url'
import type { Block } from '@/shared/lib/types'

// ISR: this is the page people share on Discord, so it must be served from cache.
// Edits call revalidatePath(`/s/${id}`) so changes still show up right away.
export const revalidate = 60

interface Props {
  params: { sectionId: string }
}


export default async function FocusedSectionPage({ params }: Props) {
  const supabase = getSupabaseClient()

  const { data: section, error } = await supabase
    .from('sections')
    .select(`
      *,
      profiles!inner(id, username, display_name, avatar_url, bio)
    `)
    .eq('id', params.sectionId)
    .eq('visible', true)
    .single()

  if (error || !section) {
    notFound()
  }

  const { count: otherSectionsCount } = await supabase
    .from('sections')
    .select('*', { count: 'exact', head: true })
    .eq('profile_id', section.profile_id)
    .eq('visible', true)
    .neq('id', params.sectionId)

  return (
    <SectionPageClient
      section={section}
      otherSectionsCount={otherSectionsCount}
    />
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const supabase = getSupabaseClient()

  const { data: section } = await supabase
    .from('sections')
    .select(`
      *,
      profiles!inner(username, display_name, is_nsfw)
    `)
    .eq('id', params.sectionId)
    .single()

  if (!section || !section.profiles) {
    return {
      title: 'Section Not Found',
    }
  }

  const blocks = Array.isArray(section.blocks) ? (section.blocks as unknown as Block[]) : []
  const textBlock = blocks.find((b) => b.type === 'text')
  const description = textBlock?.content?.text
    ? textBlock.content.text.replace(/<[^>]*>/g, '').substring(0, 160)
    : `Check out ${section.title} by ${
        section.profiles.display_name || section.profiles.username
      }`

  const isAdult = !!section.is_nsfw || !!section.profiles.is_nsfw
  const robotsDirective = isAdult
    ? 'noindex, nofollow'
    : 'index, follow'
  
  const username = section.profiles.username
  const sectionSlug = section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const canonicalUrl = `${SITE_URL}/${username}/${sectionSlug}`

  return {
    title: `${section.title} by ${
      section.profiles.display_name || section.profiles.username
    }`,
    description,
    robots: robotsDirective,
    ...(isAdult ? { other: { rating: 'adult' } } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: section.title,
      description,
      url: canonicalUrl, // Use user-friendly URL instead of /s/{id}
      type: 'article',
      images: [
        {
          url: `${SITE_URL}/s/${params.sectionId}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: section.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: section.title,
      description,
      images: [`${SITE_URL}/s/${params.sectionId}/opengraph-image`],
    },
  }
}
