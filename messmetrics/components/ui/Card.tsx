import { cn } from '@/lib/utils'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: 'green' | 'red' | 'blue' | 'amber'
}

export function Card({ className, accent, style, ...props }: CardProps) {
  const accentStyles: Record<string, React.CSSProperties> = {
    green: { borderLeft: '3px solid var(--green-light)', background: '#f9fefb' },
    red:   { borderLeft: '3px solid var(--amber-light)', background: '#fef9f7' },
    blue:  { borderLeft: '3px solid var(--teal-light)',  background: '#f7fbff' },
    amber: { borderLeft: '3px solid #e9c46a',            background: '#fffef7' },
  }
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        border: '1px solid var(--border)',
        padding: '20px',
        ...(accent ? accentStyles[accent] : {}),
        ...style,
      }}
      {...props}
    />
  )
}

export function MetricCard({ label, value, sub, accent }: {
  label: string; value: string | number; sub?: string; accent?: 'green' | 'red' | 'blue' | 'amber'
}) {
  return (
    <Card accent={accent}>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 600, color: 'var(--text)', lineHeight: 1.2 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-hint)', marginTop: 4 }}>{sub}</div>}
    </Card>
  )
}
