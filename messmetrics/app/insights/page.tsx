'use client'
import { useEffect, useState } from 'react'
import AppShell, { useApp } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { createClient } from '@/lib/supabase-client'
import { EntryWithItems, InsightRule } from '@/types'
import { wastePct, fmt, last14Days } from '@/lib/utils'
import { Send, Sparkles } from 'lucide-react'

function generateInsights(entries: EntryWithItems[]): InsightRule[] {
  const itemMap: Record<string, { cooked: number; wasted: number; days: number }> = {}
  entries.forEach(e => (e.food_items || []).forEach(i => {
    if (!itemMap[i.name]) itemMap[i.name] = { cooked: 0, wasted: 0, days: 0 }
    itemMap[i.name].cooked += i.cooked_kg
    itemMap[i.name].wasted += i.wasted_kg
    itemMap[i.name].days++
  }))

  const result: InsightRule[] = []
  const totalWaste = entries.reduce((s, e) => s + (e.food_items || []).reduce((a, i) => a + i.wasted_kg, 0), 0)
  const totalCooked = entries.reduce((s, e) => s + (e.food_items || []).reduce((a, i) => a + i.cooked_kg, 0), 0)
  const savings = (totalWaste * 0.3 * 80).toFixed(0)

  result.push({
    level: 'medium', icon: '📊', title: 'Summary analysis',
    body: `Over ${entries.length} days, ${fmt(totalWaste)} kg of food was wasted (${wastePct(totalCooked, totalWaste)}% of total cooked). Estimated cost: ₹${(totalWaste * 80).toFixed(0)}. Reducing waste to 12% could save ~₹${savings} per fortnight.`,
    action: 'Focus on high-waste items first and set a target of <15% per item.'
  })

  Object.entries(itemMap).forEach(([name, d]) => {
    const p = wastePct(d.cooked, d.wasted)
    const avgPerDay = (d.cooked / d.days).toFixed(1)
    const reducedQty = (d.cooked / d.days * (1 - (p - 12) / 100)).toFixed(1)
    if (p > 25) result.push({
      level: 'high', icon: '⚠', title: `Reduce ${name} quantity`,
      body: `${name} has a ${p}% waste rate — well above the 15% threshold. Average ${avgPerDay} kg/day cooked.`,
      action: `Reduce to ~${reducedQty} kg/day. This could save ~${fmt((d.cooked / d.days - parseFloat(reducedQty)) * 14 * 80 / 14)} kg waste/day.`
    })
    else if (p > 15) result.push({
      level: 'medium', icon: '💡', title: `Optimize ${name} portions`,
      body: `${name} wastage is ${p}% — moderately high. Consider adjusting quantities on low-attendance days.`,
      action: `Monitor attendance and reduce by ~10% on weekends or low-turnout days.`
    })
    else result.push({
      level: 'low', icon: '✓', title: `${name} is well managed`,
      body: `${name} has a healthy ${p}% waste rate. Current quantity of ~${avgPerDay} kg/day is well-calibrated.`,
      action: `Maintain current quantity. Document this as a best-practice baseline.`
    })
  })
  return result
}

function InsightsContent() {
  const { activeMess } = useApp()
  const [entries, setEntries] = useState<EntryWithItems[]>([])
  const [insights, setInsights] = useState<InsightRule[] | null>(null)
  const [generating, setGenerating] = useState(false)
  const [question, setQuestion] = useState('')
  const [aiResponse, setAiResponse] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  useEffect(() => {
    if (!activeMess) return
    const fetch = async () => {
      const supabase = createClient()
      const { data } = await supabase.from('food_entries').select('*, food_items(*)')
        .eq('mess_id', activeMess.id).gte('date', last14Days()).order('date')
      setEntries((data || []) as EntryWithItems[])
    }
    fetch()
  }, [activeMess])

  const handleGenerate = () => {
    setGenerating(true)
    setTimeout(() => { setInsights(generateInsights(entries)); setGenerating(false) }, 1000)
  }

  const handleAsk = async () => {
    if (!question.trim() || !activeMess) return
    setAiLoading(true); setAiResponse('')
    const summary = Object.entries(
      entries.reduce((acc: Record<string, { cooked: number; wasted: number }>, e) => {
        (e.food_items || []).forEach(i => {
          if (!acc[i.name]) acc[i.name] = { cooked: 0, wasted: 0 }
          acc[i.name].cooked += i.cooked_kg; acc[i.name].wasted += i.wasted_kg
        })
        return acc
      }, {})
    ).map(([k, v]) => `${k}: ${fmt(v.cooked)}kg cooked, ${fmt(v.wasted)}kg wasted (${wastePct(v.cooked, v.wasted)}%)`).join('; ')

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, messName: activeMess.name, summary, days: entries.length })
      })
      const data = await res.json()
      setAiResponse(data.response || 'No response received.')
    } catch {
      setAiResponse('Unable to connect. Check your ANTHROPIC_API_KEY environment variable.')
    }
    setAiLoading(false)
  }

  if (!activeMess) return <EmptyState icon="🍽️" message="No mess selected" />

  const levelColor = (l: string) => l === 'high' ? 'red' : l === 'medium' ? 'amber' : 'green'

  return (
    <div>
      {/* Rule-based */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 500 }}>Automated Insights</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Rule-based analysis of last 14 days</div>
          </div>
          <Button onClick={handleGenerate} disabled={generating || entries.length === 0} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} /> {generating ? 'Analyzing...' : 'Generate'}
          </Button>
        </div>
        {generating && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 0', fontSize: 13, color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', gap: 4 }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--teal-light)', animation: 'pulse 1.2s infinite', animationDelay: `${i*0.2}s` }} />
              ))}
            </div>
            Analyzing data patterns...
          </div>
        )}
      </Card>

      {insights?.map((ins, i) => (
        <div key={i} style={{
          background: '#fff', borderRadius: 12, border: '1px solid var(--border)', padding: 18, marginBottom: 12,
          borderLeft: `4px solid ${ins.level === 'high' ? '#ef4444' : ins.level === 'medium' ? '#f59e0b' : '#52b788'}`,
          background: ins.level === 'high' ? '#fff9f9' : ins.level === 'medium' ? '#fffdf5' : '#f9fefb',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, background: ins.level === 'high' ? '#fee2e2' : ins.level === 'medium' ? '#fef3c7' : 'var(--green-pale)', flexShrink: 0 }}>
              {ins.icon}
            </div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{ins.title}</div>
            <Badge variant={levelColor(ins.level) as any} style={{ marginLeft: 'auto', flexShrink: 0 } as any}>{ins.level}</Badge>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, marginLeft: 38 }}>{ins.body}</div>
          <div style={{ marginTop: 8, marginLeft: 38, padding: '8px 14px', background: '#f5f3ee', borderRadius: 8, fontSize: 12, borderLeft: '2px solid var(--green-light)' }}>{ins.action}</div>
        </div>
      ))}

      {/* AI Chat */}
      <Card style={{ marginTop: 24 }}>
        <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>Ask AI Assistant</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>Powered by Claude — asks questions about your actual data</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {['What items should I reduce?', 'How can I reduce dal waste?', 'Give me a weekly plan', 'Which day has most waste?'].map(q => (
            <button key={q} onClick={() => setQuestion(q)}
              style={{ padding: '5px 12px', borderRadius: 20, border: '1px solid var(--border)', background: 'transparent', fontSize: 11, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', color: 'var(--text-muted)' }}>
              {q}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            value={question} onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAsk()}
            placeholder="Ask about your wastage data..."
            style={{ flex: 1, padding: '10px 14px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13.5, fontFamily: 'DM Sans, sans-serif', background: '#fff' }}
          />
          <Button onClick={handleAsk} disabled={aiLoading || !question.trim()} style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <Send size={13} /> {aiLoading ? '...' : 'Ask AI'}
          </Button>
        </div>
        {aiLoading && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
          {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--teal-light)' }} />)}
          AI is analyzing your data...
        </div>}
        {aiResponse && (
          <div style={{ marginTop: 12, background: '#f0f8ff', border: '1px solid var(--teal-pale)', borderRadius: 8, padding: '14px 16px' }}>
            <div style={{ fontSize: 10, color: 'var(--teal)', fontWeight: 500, letterSpacing: '.5px', textTransform: 'uppercase', marginBottom: 8 }}>AI Response</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.7, color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{aiResponse}</div>
          </div>
        )}
      </Card>
    </div>
  )
}

export default function InsightsPage() {
  return <AppShell pageTitle="AI Insights"><InsightsContent /></AppShell>
}
