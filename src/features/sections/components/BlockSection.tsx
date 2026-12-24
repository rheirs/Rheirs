'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Section } from '@/shared/lib/types'
import {
  TextBlock,
  ImageBlock,
  GalleryBlock,
  CarouselBlock,
  QuoteBlock,
  DividerBlock,
  LinksBlock,
  AudioBlock,
  MusicBlock,
  ThoughtsBlock,
  EmbedBlock,
} from './blocks'
import LockedBlock from './LockedBlock'
import GuestbookBlock from './blocks/GuestbookBlock'
import PagedReader, { ReaderImage } from './PagedReader'
import ReadingToolbar from './ReadingToolbar'
import { useIsWide, useReadingLayout } from '../hooks/useReadingLayout'
import { useUnlockedBlocks } from '../hooks/useUnlockedBlocks'

interface Props {
  section: Section
}

/** The reading layout switch only appears on pages with at least this many images. */
const MIN_IMAGES_FOR_LAYOUT_SWITCH = 3

export default function BlockSection({ section }: Props) {
  // Locked blocks arrive as placeholders; the hook swaps in content the visitor has unlocked
  const { blocks: openBlocks, sharedCode, handleUnlocked } = useUnlockedBlocks(section.id, section.blocks)
  const sortedBlocks = useMemo(() => [...openBlocks].sort((a, b) => a.position - b.position), [openBlocks])
  const { mode, rtl, setMode, setRtl } = useReadingLayout()
  const isWide = useIsWide()
  const readerRef = useRef<HTMLDivElement>(null)
  const previousMode = useRef(mode)

  // Every image on the page, in order: single image blocks and gallery images
  const readerImages = useMemo(() => {
    const list: ReaderImage[] = []
    for (const block of sortedBlocks) {
      if (block.type === 'image' && block.content.image?.url) {
        const image = block.content.image
        list.push({ url: image.url, caption: image.caption, alt: image.alt })
      } else if (block.type === 'gallery') {
        for (const image of block.content.images || []) {
          if (image?.url) list.push({ url: image.url, caption: image.caption, alt: (image as any).alt })
        }
      }
    }
    return list
  }, [sortedBlocks])

  const canSwitch = readerImages.length >= MIN_IMAGES_FOR_LAYOUT_SWITCH
  // A spread needs room; on narrow screens it falls back to single pages
  const effectiveMode = !canSwitch ? 'scroll' : mode === 'spread' && !isWide ? 'single' : mode
  const paged = effectiveMode !== 'scroll'

  // After switching into a paged layout, bring the reader to the top of the screen
  useEffect(() => {
    if (previousMode.current === 'scroll' && mode !== 'scroll') {
      readerRef.current?.scrollIntoView({ block: 'start' })
    }
    previousMode.current = mode
  }, [mode])

  const renderBlock = (block: (typeof sortedBlocks)[number]) => (
    <div key={block.id}>
      {block.locked && (
        <LockedBlock sectionId={section.id} block={block} suggestedCode={sharedCode} onUnlocked={handleUnlocked} />
      )}
      {!block.locked && block.type === 'text' && <TextBlock block={block} />}
      {!block.locked && block.type === 'image' && <ImageBlock block={block} />}
      {!block.locked && block.type === 'gallery' && <GalleryBlock block={block} />}
      {!block.locked && block.type === 'carousel' && <CarouselBlock block={block} />}
      {!block.locked && block.type === 'quote' && <QuoteBlock block={block} />}
      {!block.locked && block.type === 'divider' && <DividerBlock block={block} />}
      {!block.locked && block.type === 'links' && <LinksBlock block={block} />}
      {!block.locked && block.type === 'audio' && <AudioBlock block={block} />}
      {!block.locked && block.type === 'thoughts' && <ThoughtsBlock block={block} />}
      {!block.locked && block.type === 'music' && <MusicBlock block={block} />}
      {!block.locked && block.type === 'embed' && <EmbedBlock block={block} />}
      {!block.locked && block.type === 'guestbook' && <GuestbookBlock block={block} sectionId={section.id} />}
    </div>
  )

  return (
    <>
      <div className="space-y-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-serif">{section.title}</h2>
        </div>

        {canSwitch && (
          // Stays under the navbar while reading so the layout can be changed at any point
          <div className="sticky top-[4.5rem] z-30 -mx-1 flex justify-end bg-black/85 px-1 py-2 backdrop-blur">
            <ReadingToolbar mode={effectiveMode} rtl={rtl} canSpread={isWide} onModeChange={setMode} onRtlChange={setRtl} />
          </div>
        )}

        {sortedBlocks.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No content yet</p>
        ) : paged ? (
          <div className="space-y-6">
            <div ref={readerRef} className="scroll-mt-32">
              <PagedReader images={readerImages} mode={effectiveMode as 'single' | 'spread'} rtl={rtl} />
            </div>
            {/* Text, links, audio and the like stay available below the reader */}
            {sortedBlocks
              .filter((block) => block.locked || (block.type !== 'image' && block.type !== 'gallery'))
              .map(renderBlock)}
          </div>
        ) : (
          <div className="space-y-6">{sortedBlocks.map(renderBlock)}</div>
        )}
      </div>
    </>
  )
}
