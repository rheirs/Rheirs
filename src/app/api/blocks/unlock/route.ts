import { NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/shared/lib/supabase-server'
import { checkRateLimit, getClientIP } from '@/shared/lib/rate-limit'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * POST { sectionId, blockId, code } -> { block }
 * Checks a visitor's code with unlock_block() (migration 057), which only the service role may run.
 * 401 wrong code, 429 too many tries.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const sectionId = typeof body?.sectionId === 'string' ? body.sectionId : ''
  const blockId = typeof body?.blockId === 'string' ? body.blockId.slice(0, 100) : ''
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  if (!UUID.test(sectionId) || !blockId || code.length < 4 || code.length > 64) {
    return NextResponse.json({ error: 'That code is not right.' }, { status: 401 })
  }

  // Codes can be short, so limit tries per visitor and also per block from everyone together
  const target = `${sectionId}:${blockId}`
  const mine = checkRateLimit(`unlock:${getClientIP(request)}:${target}`, { limit: 8, windowMs: 10 * 60_000 })
  if (!mine.allowed || !checkRateLimit(`unlock-all:${target}`, { limit: 100, windowMs: 10 * 60_000 }).allowed) {
    return NextResponse.json({ error: 'Too many tries. Wait a few minutes.' }, { status: 429 })
  }

  const admin = getSupabaseAdminClient()
  if (!admin) return NextResponse.json({ error: 'Unlocking is not set up.' }, { status: 503 })

  // The service role skips the read rules, so check here that the page is one visitors can open
  const { data: section } = await admin.from('sections').select('id').eq('id', sectionId).eq('visible', true).maybeSingle()
  if (!section) return NextResponse.json({ error: 'That code is not right.' }, { status: 401 })

  const { data, error } = await admin.rpc('unlock_block', { p_section_id: sectionId, p_block_id: blockId, p_code: code })
  if (error) {
    console.error('[unlock] unlock_block failed', error)
    return NextResponse.json({ error: 'Could not check the code.' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ error: 'That code is not right.' }, { status: 401 })

  return NextResponse.json({ block: data }, { headers: { 'Cache-Control': 'no-store' } })
}
