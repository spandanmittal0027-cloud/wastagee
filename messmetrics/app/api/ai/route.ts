import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { question, messName, summary, days } = await req.json()

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ response: 'ANTHROPIC_API_KEY not set. Add it to your .env.local file.' }, { status: 200 })
  }

  const systemPrompt = `You are MessMetrics AI — a food wastage analyst for mess facilities (hostels, cafeterias, institutions).
Your job is to help reduce food waste and cut costs for "${messName}".
Be concise, practical, and data-driven. Use bullet points. Give specific, actionable numbers.
Data summary (${days} days): ${summary}
Always end with a clear, numbered action plan.`

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: 'user', content: question }],
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    return NextResponse.json({ response: `API error: ${err}` }, { status: 200 })
  }

  const data = await response.json()
  const text = data.content?.map((c: any) => c.text || '').join('') || 'No response.'
  return NextResponse.json({ response: text })
}
