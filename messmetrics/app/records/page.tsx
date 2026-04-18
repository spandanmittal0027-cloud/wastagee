'use client'
import { useEffect, useState } from 'react'
import AppShell, { useApp } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { createClient } from '@/lib/supabase-client'
import { EntryWithItems } from '@/types'
import { wastePct, fmt, fmtDate } from '@/lib/utils'

function RecordsContent() {
  const { activeMess } = useApp()
  const [entries, setEntries] = useState<EntryWithItems[]>([])
  const [loading, setLoading] = useState(true)
  const [fromDate, setFromDate] = useState('')

  useEffect(() => {
    if (!activeMess) return
    const fetch = async () => {
      setLoading(true)
      const supabase = createClient()
      let q = supabase.from('food_entries').select('*, food_items(*)').eq('mess_id', activeMess.id).order('date', { ascending: false })
      if (fromDate) q = q.gte('date', fromDate)
      const { data } = await q
      setEntries((data || []) as EntryWithItems[])
      setLoading(false)
    }
    fetch()
  }, [activeMess, fromDate])

  if (!activeMess) return <EmptyState icon="🍽️" message="No mess selected" />
  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Filter from date</label>
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
            style={{ padding: '7px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, fontFamily: 'DM Sans, sans-serif' }} />
        </div>
        {fromDate && <button onClick={() => setFromDate('')} style={{ marginTop: 18, padding: '6px 12px', background: 'transparent', border: '1px solid var(--border)', borderRadius: 7, fontSize: 12, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Clear</button>}
        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 18 }}>{entries.length} records</span>
      </div>

      {entries.length === 0 ? <EmptyState icon="📋" message="No records found" sub="Try clearing the filter or add data entries" /> : (
        entries.map(entry => {
          const totalCooked = (entry.food_items || []).reduce((s, i) => s + i.cooked_kg, 0)
          const totalWasted = (entry.food_items || []).reduce((s, i) => s + i.wasted_kg, 0)
          const p = wastePct(totalCooked, totalWasted)
          return (
            <div key={entry.id} style={{ background: '#fff', borderRadius: 12, border: '1px solid var(--border)', padding: '18px', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>{fmtDate(entry.date)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{entry.people_served} people served</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Total waste: <strong>{fmt(totalWasted)} kg</strong></div>
                  <Badge variant={p > 20 ? 'red' : p > 10 ? 'amber' : 'green'}>{p}% wasted</Badge>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 8 }}>
                {(entry.food_items || []).map(item => {
                  const ip = wastePct(item.cooked_kg, item.wasted_kg)
                  return (
                    <div key={item.id} style={{ background: '#faf9f6', borderRadius: 8, padding: '8px 10px' }}>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>{item.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{fmt(item.cooked_kg)} kg cooked</div>
                      <div style={{ fontSize: 11, color: 'var(--amber-light)', marginTop: 1 }}>{fmt(item.wasted_kg)} kg wasted</div>
                      <div style={{ height: 4, background: '#e8e4dc', borderRadius: 2, marginTop: 5, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(ip, 100)}%`, background: ip > 20 ? 'var(--amber-light)' : 'var(--green-light)', borderRadius: 2 }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}

export default function RecordsPage() {
  return <AppShell pageTitle="Records"><RecordsContent /></AppShell>
}
