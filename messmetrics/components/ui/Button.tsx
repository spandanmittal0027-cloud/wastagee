interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'sm' | 'md'
}

const variantStyles = {
  primary:   { background: 'var(--green)',  color: '#fff', border: 'none' },
  secondary: { background: 'transparent',   color: 'var(--text)', border: '1px solid var(--border)' },
  danger:    { background: 'var(--amber)',   color: '#fff', border: 'none' },
}
const sizeStyles = {
  sm: { padding: '6px 14px', fontSize: 12 },
  md: { padding: '9px 18px', fontSize: 13.5 },
}

export function Button({ variant = 'primary', size = 'md', style, disabled, ...props }: ButtonProps) {
  return (
    <button
      disabled={disabled}
      style={{
        borderRadius: 8,
        fontFamily: 'DM Sans, sans-serif',
        fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
        transition: 'all .15s',
        ...variantStyles[variant],
        ...sizeStyles[size],
        ...style,
      }}
      {...props}
    />
  )
}
