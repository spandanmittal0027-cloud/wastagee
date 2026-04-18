import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

export async function GET(req: NextRequest) {
  const supabase = createClient()
  const { searchParams } = new URL(req.url)
  const messId = searchParams.get('mess_id')
  const from = searchParams.get('from')

  if (!messId) return NextResponse.json({ error: 'mess_id required' }, { status: 400 })

  let query = supabase.from('food_entries').select('*, food_items(*)').eq('mess_id', messId).order('date', { ascending: false })
  if (from) query = query.gte('date', from)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
