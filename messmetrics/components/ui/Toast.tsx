'use client'
import { useEffect } from 'react'

interface ToastProps {
  message: string
  show: boolean
  onHide: () => void
}

export function Toast({ message, show, onHide }: ToastProps) {
  useEffect(() => {
    if (show) {
      const t = setTimeout(onHide, 2500)
      return () => clearTimeout(t)
    }
  }, [show])

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24,
      background: '#1a1a1a', color: '#fff',
      padding: '12px 18px', borderRadius: 8, fontSize: 13,
      zIndex: 1000,
      opacity: show ? 1 : 0,
      transform: show ? 'translateY(0)' : 'translateY(10px)',
      transition: 'all .3s',
      pointerEvents: 'none',
    }}>
      {message}
    </div>
  )
}
