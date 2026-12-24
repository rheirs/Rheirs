'use client'

import { useMemo } from 'react'
import { Block } from '@/shared/lib/types'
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
import GuestbookBlock from './blocks/GuestbookBlock'
import LockedBlock from './LockedBlock'
import { useUnlockedBlocks } from '../hooks/useUnlockedBlocks'

interface Props {
  sectionId: string
  blocks: Block[]
}

/**
 * Every block of a page, in order, for the full-page views (/username/page and /s/id).
 * Handles locked blocks (placeholders until a visitor enters the code) and guestbooks,
 * which need to be client components even when the page itself is rendered on the server.
 */
export default function BlockList({ sectionId, blocks }: Props) {
  const { blocks: openBlocks, sharedCode, handleUnlocked } = useUnlockedBlocks(sectionId, blocks)
  const sorted = useMemo(() => [...openBlocks].sort((a, b) => a.position - b.position), [openBlocks])

  return (
    <>
      {sorted.map((block) => {
        if (block.locked) {
          return (
            <LockedBlock key={block.id} sectionId={sectionId} block={block} suggestedCode={sharedCode} onUnlocked={handleUnlocked} />
          )
        }
        switch (block.type) {
          case 'text':
            return <TextBlock key={block.id} block={block} />
          case 'image':
            return <ImageBlock key={block.id} block={block} />
          case 'gallery':
            return <GalleryBlock key={block.id} block={block} />
          case 'carousel':
            return <CarouselBlock key={block.id} block={block} />
          case 'quote':
            return <QuoteBlock key={block.id} block={block} />
          case 'divider':
            return <DividerBlock key={block.id} block={block} />
          case 'links':
            return <LinksBlock key={block.id} block={block} />
          case 'audio':
            return <AudioBlock key={block.id} block={block} />
          case 'thoughts':
            return <ThoughtsBlock key={block.id} block={block} />
          case 'music':
            return <MusicBlock key={block.id} block={block} />
          case 'embed':
            return <EmbedBlock key={block.id} block={block} />
          case 'guestbook':
            return <GuestbookBlock key={block.id} block={block} sectionId={sectionId} />
          default:
            return null
        }
      })}
    </>
  )
}
