'use client'
import { useState } from 'react'
import AppShell, { useApp } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { createClient } from '@/lib/supabase-client'

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '9px 12px',
  border: '1px solid var(--border)', borderRadius: 8,
  fontSize: 13.5, fontFamily: 'DM Sans, sans-serif', background: '#fff',
}

function SettingsContent() {
  const { messes, refreshMesses, showToast } = useApp()
  const [tab, setTab] = useState<'messes' | 'join' | 'create'>('messes')
  const [newMess, setNewMess] = useState({ name: '', type: 'Hostel', capacity: '' })
  const [joinId, setJoinId] = useState('')
  const [saving, setSaving] = useState(false)

  const handleCreate = async () => {
    if (!newMess.name || !newMess.capacity) { showToast('Fill all fields'); return }
    setSaving(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: mess, error: messErr } = await supabase.from('messes')
      .insert({ name: newMess.name, type: newMess.type, capacity: parseInt(newMess.capacity), created_by: user!.id })
      .select().single()

    if (messErr) { showToast('Error creating mess: ' + messErr.message); setSaving(false); return }

    // Auto-join as admin
    await supabase.from('mess_members').insert({ mess_id: mess.id, user_id: user!.id, role: 'admin' })

    await refreshMesses()
    showToast(`✓ "${newMess.name}" created!`)
    setNewMess({ name: '', type: 'Hostel', capacity: '' })
    setTab('messes')
    setSaving(false)
  }

  const handleJoin = async () => {
    if (!joinId.trim()) { showToast('Enter a Mess ID'); return }
    setSaving(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: mess } = await supabase.from('messes').select().eq('id', joinId.trim()).single()
    if (!mess) { showToast('Mess not found. Check the ID.'); setSaving(false); return }

    const { error } = await supabase.from('mess_members').insert({ mess_id: joinId.trim(), user_id: user!.id, role: 'member' })
    if (error) { showToast(error.code === '23505' ? 'Already a member' : 'Error joining mess'); setSaving(false); return }

    await refreshMesses()
    showToast(`✓ Joined "${mess.name}"!`)
    setJoinId('')
    setTab('messes')
    setSaving(false)
  }

  const tabs = [
    { id: 'messes', label: 'My Messes' },
    { id: 'create', label: 'Create Mess' },
    { id: 'join', label: 'Join Mess' },
  ]

  return (
    <div style={{ maxWidth: 600 }}>
      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 2, background: '#f0ece4', padding: 3, borderRadius: 8, marginBottom: 20, width: 'fit-content' }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            style={{ padding: '7px 18px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13, fontFamily: 'DM Sans, sans-serif', fontWeight: tab === t.id ? 500 : 400, background: tab === t.id ? '#fff' : 'transparent', color: tab === t.id ? 'var(--text)' : 'var(--text-muted)', boxShadow: tab === t.id ? '0 1px 3px rgba(0,0,0,.08)' : 'none', transition: 'all .15s' }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'messes' && (
        <Card>
          <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>Messes You're In</div>
          {messes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-hint)', fontSize: 13 }}>
              You haven't joined any mess yet.<br />Create one or join with a Mess ID.
            </div>
          ) : (
            messes.map(m => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Cap. {m.capacity} · ID: {m.id.slice(0, 8)}...</div>
                </div>
                <Badge variant="blue">{m.type}</Badge>
              </div>
            ))
          )}
          {messes.length > 0 && (
            <div style={{ marginTop: 16, padding: 12, background: '#f5f3ee', borderRadius: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--text)' }}>Share your Mess ID</strong> so others can join.<br />
              Find it in the list above — share the full UUID from Settings → My Messes.
            </div>
          )}
        </Card>
      )}

      {tab === 'create' && (
        <Card>
          <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>Create a New Mess</div>
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>Mess Name</label>
            <input value={newMess.name} onChange={e => setNewMess(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Hostel B Mess" style={inputStyle} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>Type</label>
              <select value={newMess.type} onChange={e => setNewMess(p => ({ ...p, type: e.target.value }))} style={inputStyle}>
                <option>Hostel</option><option>Cafeteria</option><option>Institution</option><option>Other</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>Capacity (people)</label>
              <input type="number" value={newMess.capacity} onChange={e => setNewMess(p => ({ ...p, capacity: e.target.value }))} placeholder="e.g. 200" style={inputStyle} />
            </div>
          </div>
          <Button onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create Mess'}</Button>
        </Card>
      )}

      {tab === 'join' && (
        <Card>
          <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Join an Existing Mess</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>Ask your mess admin for the Mess ID (UUID)</div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>Mess ID</label>
            <input value={joinId} onChange={e => setJoinId(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" style={inputStyle} />
          </div>
          <Button onClick={handleJoin} disabled={saving}>{saving ? 'Joining...' : 'Join Mess'}</Button>
        </Card>
      )}

      {/* About */}
      <Card style={{ marginTop: 16, background: '#faf9f6' }}>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.8 }}>
          <strong style={{ color: 'var(--text)' }}>MessMetrics v1.0</strong><br />
          Built with Next.js 14 · Supabase · Chart.js · Claude AI<br />
          <span style={{ fontSize: 12 }}>AI insights powered by Anthropic's Claude API</span>
        </div>
      </Card>
    </div>
  )
}

export default function SettingsPage() {
  return <AppShell pageTitle="Settings"><SettingsContent /></AppShell>
}
