type BadgeVariant = 'green' | 'red' | 'blue' | 'amber' | 'gray'

const styles: Record<BadgeVariant, React.CSSProperties> = {
  green: { background: 'var(--green-pale)', color: 'var(--green)' },
  red:   { background: 'var(--amber-pale)', color: 'var(--amber)' },
  blue:  { background: 'var(--teal-pale)',  color: 'var(--teal)'  },
  amber: { background: '#fef3c7',           color: '#92400e'       },
  gray:  { background: '#f0ece4',           color: 'var(--text-muted)' },
}

export function Badge({ children, variant = 'gray' }: { children: React.ReactNode; variant?: BadgeVariant }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '3px 9px',
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 500,
      ...styles[variant],
    }}>{children}</span>
  )
}
