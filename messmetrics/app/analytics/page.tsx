'use client'
import { useEffect, useState } from 'react'
import AppShell, { useApp } from '@/components/layout/AppShell'
import { Card, MetricCard } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { createClient } from '@/lib/supabase-client'
import { EntryWithItems } from '@/types'
import { wastePct, fmt, last14Days } from '@/lib/utils'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler)

const COLORS = ['#52b788','#5fa8d3','#e76f51','#e9c46a','#a8dadc','#f4a261','#264653','#2a9d8f']

function AnalyticsContent() {
  const { activeMess } = useApp()
  const [entries, setEntries] = useState<EntryWithItems[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!activeMess) return
    const fetchData = async () => {
      setLoading(true)
      const supabase = createClient()
      const { data } = await supabase
        .from('food_entries').select('*, food_items(*)')
        .eq('mess_id', activeMess.id).gte('date', last14Days())
        .order('date', { ascending: true })
      setEntries((data || []) as EntryWithItems[])
      setLoading(false)
    }
    fetchData()
  }, [activeMess])

  if (!activeMess) return <EmptyState icon="🍽️" message="No mess selected" />
  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
  if (entries.length === 0) return <EmptyState icon="📊" message="Not enough data" sub="Add at least a few days of entries to see analytics" />

  const last7 = entries.slice(-7)
  const labels7 = last7.map(e => new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }))
  const wasted7 = last7.map(e => parseFloat(((e.food_items || []).reduce((a, i) => a + i.wasted_kg, 0)).toFixed(1)))

  const itemMap: Record<string, { cooked: number; wasted: number }> = {}
  entries.forEach(e => (e.food_items || []).forEach(i => {
    if (!itemMap[i.name]) itemMap[i.name] = { cooked: 0, wasted: 0 }
    itemMap[i.name].cooked += i.cooked_kg
    itemMap[i.name].wasted += i.wasted_kg
  }))
  const itemNames = Object.keys(itemMap)

  const opts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: '#f0ece4' } } } }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card>
          <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 14 }}>Daily Wastage Trend</div>
          <div style={{ height: 220 }}>
            <Line data={{ labels: labels7, datasets: [{ label: 'Wasted kg', data: wasted7, borderColor: '#e76f51', backgroundColor: 'rgba(231,111,81,.1)', fill: true, tension: 0.4, pointRadius: 4 }] }}
              options={{ ...opts, scales: { x: { grid: { display: false } }, y: { grid: { color: '#f0ece4' } } } }} />
          </div>
        </Card>
        <Card>
          <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 14 }}>Waste by Item</div>
          <div style={{ height: 220 }}>
            <Doughnut
              data={{ labels: itemNames, datasets: [{ data: itemNames.map(n => parseFloat(itemMap[n].wasted.toFixed(1))), backgroundColor: COLORS.slice(0, itemNames.length), borderWidth: 2, borderColor: '#fff' }] }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { font: { size: 11 }, padding: 10 } } } }}
            />
          </div>
        </Card>
      </div>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Cooked vs Wasted per Item (14 days)</div>
          <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--text-muted)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: '#cae9ff', display: 'inline-block' }}></span>Cooked</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: '#e76f51', display: 'inline-block' }}></span>Wasted</span>
          </div>
        </div>
        <div style={{ height: 220 }}>
          <Bar
            data={{ labels: itemNames, datasets: [
              { label: 'Cooked', data: itemNames.map(n => parseFloat(itemMap[n].cooked.toFixed(1))), backgroundColor: '#cae9ff', borderRadius: 4 },
              { label: 'Wasted', data: itemNames.map(n => parseFloat(itemMap[n].wasted.toFixed(1))), backgroundColor: '#e76f51', borderRadius: 4 },
            ]}}
            options={opts}
          />
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14 }}>
        {Object.entries(itemMap).slice(0, 6).map(([name, d], i) => {
          const p = wastePct(d.cooked, d.wasted)
          return (
            <div key={name} style={{ background: '#fff', borderRadius: 12, border: '1px solid var(--border)', padding: 16, borderLeft: `3px solid ${COLORS[i]}` }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{name}</div>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{p}%</div>
              <div style={{ fontSize: 11, color: 'var(--text-hint)', marginTop: 4 }}>{fmt(d.wasted)} / {fmt(d.cooked)} kg</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  return <AppShell pageTitle="Analytics"><AnalyticsContent /></AppShell>
}
