import type { Block } from '@/shared/lib/types'

/**
 * The private page every new account starts with. It uses no remote images or songs,
 * so nothing in it can go dead. Each block shows one thing a page can do.
 */
function createOnboardingBlocks(): Block[] {
  const now = new Date().toISOString()
  const blocks: Array<Pick<Block, 'type' | 'content'>> = [
    {
      type: 'text',
      content: {
        text: '**This is your first page.** Only you can see it until you set it to Everyone.\n\nPress **Edit this page** to change anything here, or delete it and start your own.',
      },
    },
    { type: 'divider', content: {} },
    {
      type: 'journal',
      content: {
        entries: [
          { id: 't_welcome', createdAt: now, text: 'A journal keeps dated entries. Write a few lines, add up to 4 pictures, or both.' },
        ],
      },
    },
    {
      type: 'quote',
      content: { quote: 'Put here whatever you would like people to remember.', author: 'You', quoteStyle: 'minimal' },
    },
    { type: 'mailbox', content: { mailboxPrompt: 'Send me a message' } },
  ]
  return blocks.map((block, position) => ({ ...block, id: `welcome_${position}`, position }))
}

export function createOnboardingSection(profileId: string) {
  return {
    profile_id: profileId,
    title: 'Start here',
    blocks: createOnboardingBlocks(),
    position: 0,
    visible: false,
  }
}
