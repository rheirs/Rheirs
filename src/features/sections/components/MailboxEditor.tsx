'use client'

import Link from 'next/link'
import { Block } from '@/shared/lib/types'

export default function MailboxEditor({ block, onUpdate }: { block: Block; onUpdate: (updates: Partial<Block>) => void }) {
  return (
    <div className="space-y-3">
      <label className="block text-xs text-gray-400">
        Heading
        <input
          type="text"
          value={block.content.mailboxPrompt ?? ''}
          maxLength={80}
          onChange={(e) => onUpdate({ content: { ...block.content, mailboxPrompt: e.target.value } })}
          className="ui-field mt-1 w-full"
          placeholder="Send me a message"
        />
      </label>
      <p className="text-xs text-gray-400">
        Messages are private and arrive in <Link href="/dashboard/mail" className="underline">Mail</Link>, where you can reply.
      </p>
    </div>
  )
}
