'use client'
import { useState } from 'react'
import AppShell, { useApp } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { createClient } from '@/lib/supabase-client'
import { ItemInput } from '@/types'
import { wastePct } from '@/lib/utils'
import { Plus, Trash2 } from 'lucide-react'

const FOOD_ITEMS = ['Dal', 'Rice', 'Sabzi', 'Roti', 'Khichdi', 'Paneer', 'Salad', 'Dessert', 'Soup', 'Pulao', 'Curd', 'Sambar']

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px',
  border: '1px solid var(--border)', borderRadius: 7,
  fontSize: 13, fontFamily: 'DM Sans, sans-serif',
  background: '#fff',
}

function EntryContent() {
  const { activeMess, showToast } = useApp()
  const today = new Date().toISOString().split('T')[0]
  const [date, setDate] = useState(today)
  const [served, setServed] = useState('')
  const [items, setItems] = useState<ItemInput[]>([
    { name: 'Dal', cooked_kg: '', wasted_kg: '' },
    { name: 'Rice', cooked_kg: '', wasted_kg: '' },
    { name: 'Sabzi', cooked_kg: '', wasted_kg: '' },
  ])
  const [saving, setSaving] = useState(false)

  if (!activeMess) return <EmptyState icon="🍽️" message="No mess selected" sub="Create or join a mess in Settings first" />

  const addItem = () => setItems(prev => [...prev, { name: FOOD_ITEMS[0], cooked_kg: '', wasted_kg: '' }])
  const removeItem = (i: number) => setItems(prev => prev.filter((_, idx) => idx !== i))
  const updateItem = (i: number, field: keyof ItemInput, val: string) =>
    setItems(prev => prev.map((it, idx) => idx === i ? { ...it, [field]: val } : it))

  const handleSubmit = async () => {
    if (!served) { showToast('Enter number of people served'); return }
    if (items.some(i => !i.cooked_kg || !i.wasted_kg)) { showToast('Fill all item quantities'); return }
    if (items.some(i => parseFloat(i.wasted_kg) > parseFloat(i.cooked_kg))) {
      showToast('Wasted cannot exceed cooked'); return
    }
    setSaving(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    // Upsert entry
    const { data: entry, error: entryErr } = await supabase
      .from('food_entries')
      .upsert({ mess_id: activeMess.id, date, people_served: parseInt(served), created_by: user!.id }, { onConflict: 'mess_id,date' })
      .select().single()

    if (entryErr) { showToast('Error saving entry'); setSaving(false); return }

    // Delete old items then insert new
    await supabase.from('food_items').delete().eq('entry_id', entry.id)
    const { error: itemsErr } = await supabase.from('food_items').insert(
      items.map(i => ({ entry_id: entry.id, name: i.name, cooked_kg: parseFloat(i.cooked_kg), wasted_kg: parseFloat(i.wasted_kg) }))
    )
    if (itemsErr) { showToast('Error saving items'); setSaving(false); return }

    showToast('✓ Entry saved successfully!')
    setSaving(false)
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>Basic Info</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>People Served</label>
            <input type="number" placeholder="e.g. 180" value={served} onChange={e => setServed(e.target.value)} style={inputStyle} />
          </div>
        </div>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Food Items</div>
        <div style={{ fontSize: 12, color: 'var(--text-hint)', marginBottom: 14 }}>Enter quantity cooked and wasted (in kg)</div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 80px 32px', gap: 8, padding: '0 0 6px', fontSize: 10, color: 'var(--text-muted)', letterSpacing: '.5px', textTransform: 'uppercase', fontWeight: 500 }}>
          <span>Item</span><span>Cooked kg</span><span>Wasted kg</span><span>Waste %</span><span></span>
        </div>

        {items.map((item, i) => {
          const p = item.cooked_kg && item.wasted_kg ? wastePct(parseFloat(item.cooked_kg), parseFloat(item.wasted_kg)) : null
          return (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 80px 32px', gap: 8, alignItems: 'center', marginBottom: 8, background: '#faf9f6', borderRadius: 8, padding: 10 }}>
              <select value={item.name} onChange={e => updateItem(i, 'name', e.target.value)}
                style={{ ...inputStyle, background: '#fff' }}>
                {FOOD_ITEMS.map(f => <option key={f}>{f}</option>)}
              </select>
              <input type="number" placeholder="0.0" value={item.cooked_kg} onChange={e => updateItem(i, 'cooked_kg', e.target.value)} step="0.1" min="0" style={inputStyle} />
              <input type="number" placeholder="0.0" value={item.wasted_kg} onChange={e => updateItem(i, 'wasted_kg', e.target.value)} step="0.1" min="0" style={inputStyle} />
              <div style={{ textAlign: 'center' }}>
                {p !== null ? <Badge variant={p > 20 ? 'red' : p > 10 ? 'amber' : 'green'}>{p}%</Badge>
                  : <span style={{ fontSize: 12, color: 'var(--text-hint)' }}>—</span>}
              </div>
              <button onClick={() => removeItem(i)} style={{ background: 'var(--amber-pale)', border: 'none', borderRadius: 6, padding: '5px 6px', cursor: 'pointer', color: 'var(--amber)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Trash2 size={13} />
              </button>
            </div>
          )
        })}

        <Button variant="secondary" size="sm" onClick={addItem} style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={13} /> Add Item
        </Button>
      </Card>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={() => { setServed(''); setItems([{ name: 'Dal', cooked_kg: '', wasted_kg: '' }, { name: 'Rice', cooked_kg: '', wasted_kg: '' }, { name: 'Sabzi', cooked_kg: '', wasted_kg: '' }]) }}>
          Reset
        </Button>
        <Button onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving...' : 'Save Entry'}
        </Button>
      </div>
    </div>
  )
}

export default function EntryPage() {
  return <AppShell pageTitle="Data Entry"><EntryContent /></AppShell>
}
