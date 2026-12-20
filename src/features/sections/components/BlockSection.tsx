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
  EmbedBlock,
} from './blocks'

interface Props {
  section: Section
}

export default function BlockSection({ section }: Props) {
  const sortedBlocks = [...section.blocks].sort((a, b) => a.position - b.position)

  return (
    <>
      <div className="space-y-6">
        <h2 className="text-2xl font-serif mb-6">{section.title}</h2>
      
        {sortedBlocks.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No content yet</p>
        ) : (
          <div className="space-y-6">
            {sortedBlocks.map((block) => (
              <div key={block.id}>
                {block.type === 'text' && <TextBlock content={block.content} />}
                {block.type === 'image' && <ImageBlock content={block.content} />}
                {block.type === 'gallery' && <GalleryBlock content={block.content} />}
                {block.type === 'carousel' && <CarouselBlock content={block.content} />}
                {block.type === 'quote' && <QuoteBlock content={block.content} />}
                {block.type === 'divider' && <DividerBlock content={block.content} />}
                {block.type === 'links' && <LinksBlock content={block.content} />}
                {block.type === 'audio' && <AudioBlock content={block.content} />}
                {block.type === 'embed' && <EmbedBlock content={block.content} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
