'use client'
import { useEffect, useState } from 'react'
import AppShell, { useApp } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { createClient } from '@/lib/supabase-client'
import { EntryWithItems, Mess } from '@/types'
import { wastePct, fmt, last7Days } from '@/lib/utils'
import { Bar } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const COLORS = ['#52b788', '#5fa8d3', '#e76f51', '#e9c46a', '#a8dadc']

interface MessStats {
  mess: Mess
  entries: EntryWithItems[]
  totalCooked: number
  totalWasted: number
  totalServed: number
  wastePct: number
  itemMap: Record<string, { cooked: number; wasted: number }>
}

function CompareContent() {
  const { messes } = useApp()
  const [statsArr, setStatsArr] = useState<MessStats[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (messes.length === 0) { setLoading(false); return }
    const fetchAll = async () => {
      setLoading(true)
      const supabase = createClient()
      const results: MessStats[] = []
      for (const mess of messes) {
        const { data } = await supabase
          .from('food_entries').select('*, food_items(*)')
          .eq('mess_id', mess.id).gte('date', last7Days()).order('date')
        const entries = (data || []) as EntryWithItems[]
        const totalCooked = entries.reduce((s, e) => s + (e.food_items || []).reduce((a, i) => a + i.cooked_kg, 0), 0)
        const totalWasted = entries.reduce((s, e) => s + (e.food_items || []).reduce((a, i) => a + i.wasted_kg, 0), 0)
        const totalServed = entries.reduce((s, e) => s + e.people_served, 0)
        const itemMap: Record<string, { cooked: number; wasted: number }> = {}
        entries.forEach(e => (e.food_items || []).forEach(i => {
          if (!itemMap[i.name]) itemMap[i.name] = { cooked: 0, wasted: 0 }
          itemMap[i.name].cooked += i.cooked_kg
          itemMap[i.name].wasted += i.wasted_kg
        }))
        results.push({ mess, entries, totalCooked, totalWasted, totalServed, wastePct: wastePct(totalCooked, totalWasted), itemMap })
      }
      setStatsArr(results)
      setLoading(false)
    }
    fetchAll()
  }, [messes])

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
  if (messes.length === 0) return <EmptyState icon="🏫" message="No messes found" sub="Create or join messes in Settings to compare them" />
  if (statsArr.length === 0) return <EmptyState icon="📊" message="No data to compare" sub="Add data entries for your messes first" />

  const sorted = [...statsArr].sort((a, b) => a.wastePct - b.wastePct)

  return (
    <div>
      {/* Metric overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 24 }}>
        {statsArr.map((s, i) => (
          <div key={s.mess.id} style={{ background: '#fff', borderRadius: 12, border: '1px solid var(--border)', padding: 16, borderLeft: `3px solid ${COLORS[i]}` }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{s.mess.name}</div>
            <div style={{ fontSize: 26, fontWeight: 600 }}>{s.wastePct}<span style={{ fontSize: 14, fontWeight: 400 }}>%</span></div>
            <div style={{ fontSize: 11, color: 'var(--text-hint)', marginTop: 4 }}>{fmt(s.totalWasted)} kg wasted</div>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 14 }}>Waste % Comparison — Last 7 Days</div>
        <div style={{ height: 220 }}>
          <Bar
            data={{
              labels: statsArr.map(s => s.mess.name),
              datasets: [{ label: 'Waste %', data: statsArr.map(s => s.wastePct), backgroundColor: COLORS.slice(0, statsArr.length), borderRadius: 6 }]
            }}
            options={{
              responsive: true, maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: { x: { grid: { display: false } }, y: { grid: { color: '#f0ece4' }, max: 50, ticks: { callback: (v: any) => v + '%' } } }
            }}
          />
        </div>
      </Card>

      {/* Per-mess item breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 24 }}>
        {statsArr.map((s, i) => (
          <Card key={s.mess.id}>
            <div style={{ fontSize: 14, fontWeight: 500, color: COLORS[i], marginBottom: 4 }}>{s.mess.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>{s.mess.type} · cap. {s.mess.capacity}</div>
            {Object.entries(s.itemMap).slice(0, 5).map(([name, d]) => {
              const p = wastePct(d.cooked, d.wasted)
              return (
                <div key={name} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                    <span>{name}</span><span>{p}%</span>
                  </div>
                  <div style={{ height: 6, background: '#f0ece4', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.min(p, 100)}%`, background: p > 20 ? 'var(--amber-light)' : 'var(--green-light)', borderRadius: 3, transition: 'width .6s ease' }} />
                  </div>
                </div>
              )
            })}
            {Object.keys(s.itemMap).length === 0 && <div style={{ fontSize: 12, color: 'var(--text-hint)' }}>No data this week</div>}
          </Card>
        ))}
      </div>

      {/* Rankings table */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontSize: 14, fontWeight: 500 }}>Performance Rankings (7 days)</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#faf9f6' }}>
              {['Rank', 'Mess', 'Type', 'Waste %', 'Total Wasted', 'People Served', 'Status'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', letterSpacing: '.5px', textTransform: 'uppercase', borderBottom: '1px solid var(--border)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, i) => (
              <tr key={s.mess.id} style={{ borderBottom: '1px solid #f3f1eb' }}>
                <td style={{ padding: '10px 16px', fontWeight: 600 }}>#{i + 1}</td>
                <td style={{ padding: '10px 16px', fontWeight: 500 }}>{s.mess.name}</td>
                <td style={{ padding: '10px 16px' }}><Badge variant="blue">{s.mess.type}</Badge></td>
                <td style={{ padding: '10px 16px' }}>{s.wastePct}%</td>
                <td style={{ padding: '10px 16px' }}>{fmt(s.totalWasted)} kg</td>
                <td style={{ padding: '10px 16px' }}>{s.totalServed.toLocaleString('en-IN')}</td>
                <td style={{ padding: '10px 16px' }}>
                  <Badge variant={s.wastePct < 12 ? 'green' : s.wastePct < 20 ? 'amber' : 'red'}>
                    {s.wastePct < 12 ? 'Excellent' : s.wastePct < 20 ? 'Average' : 'Needs Work'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function ComparePage() {
  return <AppShell pageTitle="Compare Messes"><CompareContent /></AppShell>
}
