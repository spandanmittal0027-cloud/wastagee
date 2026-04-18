'use client'
import { useEffect, useState } from 'react'
import AppShell, { useApp } from '@/components/layout/AppShell'
import { MetricCard } from '@/components/ui/Card'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { createClient } from '@/lib/supabase-client'
import { EntryWithItems } from '@/types'
import { wastePct, fmt, last7Days } from '@/lib/utils'
import { Bar } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

function DashboardContent() {
  const { activeMess } = useApp()
  const [entries, setEntries] = useState<EntryWithItems[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!activeMess) return
    const fetchData = async () => {
      setLoading(true)
      const supabase = createClient()
      const { data } = await supabase
        .from('food_entries')
        .select('*, food_items(*)')
        .eq('mess_id', activeMess.id)
        .gte('date', last7Days())
        .order('date', { ascending: true })
      setEntries((data || []) as EntryWithItems[])
      setLoading(false)
    }
    fetchData()
  }, [activeMess])

  if (!activeMess) return (
    <EmptyState icon="🍽️" message="No mess selected" sub="Go to Settings to create or join a mess" />
  )

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>

  if (entries.length === 0) return (
    <EmptyState icon="📋" message="No data yet" sub="Start by adding today's food entry" />
  )

  const totalWasted = entries.reduce((s, e) => s + (e.food_items || []).reduce((a, i) => a + i.wasted_kg, 0), 0)
  const totalCooked = entries.reduce((s, e) => s + (e.food_items || []).reduce((a, i) => a + i.cooked_kg, 0), 0)
  const pct = wastePct(totalCooked, totalWasted)
  const avgServed = entries.length ? Math.round(entries.reduce((s, e) => s + e.people_served, 0) / entries.length) : 0

  // Item totals
  const itemMap: Record<string, number> = {}
  entries.forEach(e => (e.food_items || []).forEach(i => {
    itemMap[i.name] = (itemMap[i.name] || 0) + i.wasted_kg
  }))
  const topWasted = Object.entries(itemMap).sort((a, b) => b[1] - a[1])[0]

  const labels = entries.map(e => new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }))
  const cookedData = entries.map(e => parseFloat(((e.food_items || []).reduce((a, i) => a + i.cooked_kg, 0)).toFixed(1)))
  const wastedData = entries.map(e => parseFloat(((e.food_items || []).reduce((a, i) => a + i.wasted_kg, 0)).toFixed(1)))

  // Item breakdown table
  const itemCooked: Record<string, number> = {}
  entries.forEach(e => (e.food_items || []).forEach(i => {
    itemCooked[i.name] = (itemCooked[i.name] || 0) + i.cooked_kg
  }))

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 24 }}>
        <MetricCard label="7-Day Wastage" value={`${fmt(totalWasted)} kg`} sub={`from ${entries.length} days`} accent="green" />
        <MetricCard label="Waste %" value={`${pct}%`} sub={pct > 15 ? '⚠ Above threshold' : '✓ Within range'} accent="red" />
        <MetricCard label="Avg. Served/Day" value={avgServed} sub="people per day" accent="blue" />
        <MetricCard label="Top Wasted Item" value={topWasted?.[0] || '—'} sub={topWasted ? `${fmt(topWasted[1])} kg wasted` : 'No data'} accent="amber" />
      </div>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Cooked vs Wasted — Last 7 Days</div>
          <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--text-muted)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#cae9ff', display: 'inline-block' }}></span>Cooked
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#e76f51', display: 'inline-block' }}></span>Wasted
            </span>
          </div>
        </div>
        <div style={{ height: 240 }}>
          <Bar
            data={{ labels, datasets: [
              { label: 'Cooked (kg)', data: cookedData, backgroundColor: '#cae9ff', borderRadius: 4 },
              { label: 'Wasted (kg)', data: wastedData, backgroundColor: '#e76f51', borderRadius: 4 },
            ]}}
            options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: '#f0ece4' } } } }}
          />
        </div>
      </Card>

      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontSize: 14, fontWeight: 500 }}>Item-wise Wastage (7 days)</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#faf9f6' }}>
              {['Item', 'Total Cooked', 'Total Wasted', 'Waste %', 'Status'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', letterSpacing: '.5px', textTransform: 'uppercase', borderBottom: '1px solid var(--border)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(itemMap).sort((a, b) => b[1] - a[1]).map(([name, wasted]) => {
              const cooked = itemCooked[name] || 0
              const p = wastePct(cooked, wasted)
              return (
                <tr key={name} style={{ borderBottom: '1px solid #f3f1eb' }}>
                  <td style={{ padding: '10px 16px', fontWeight: 500 }}>{name}</td>
                  <td style={{ padding: '10px 16px' }}>{fmt(cooked)} kg</td>
                  <td style={{ padding: '10px 16px' }}>{fmt(wasted)} kg</td>
                  <td style={{ padding: '10px 16px' }}>{p}%</td>
                  <td style={{ padding: '10px 16px' }}>
                    <Badge variant={p > 20 ? 'red' : p > 10 ? 'amber' : 'green'}>
                      {p > 20 ? 'High' : p > 10 ? 'Medium' : 'Low'}
                    </Badge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <AppShell pageTitle="Overview">
      <DashboardContent />
    </AppShell>
  )
}
