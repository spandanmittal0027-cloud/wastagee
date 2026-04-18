'use client'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-client'
import { Mess } from '@/types'
import {
  LayoutDashboard, PlusCircle, Table2, BarChart3,
  Sparkles, GitCompare, Settings, LogOut, ChevronDown
} from 'lucide-react'

interface SidebarProps {
  messes: Mess[]
  activeMess: Mess | null
  onMessChange: (id: string) => void
  open: boolean
  onClose: () => void
}

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/entry', label: 'Data Entry', icon: PlusCircle },
  { href: '/records', label: 'Records', icon: Table2 },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/insights', label: 'AI Insights', icon: Sparkles },
  { href: '/compare', label: 'Compare Messes', icon: GitCompare },
]

export default function Sidebar({ messes, activeMess, onMessChange, open, onClose }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 40 }}
          onClick={onClose}
        />
      )}
      <aside style={{
        width: 224,
        background: 'var(--teal)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        position: 'fixed',
        top: 0, bottom: 0, left: 0,
        zIndex: 50,
        transform: open ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.2s ease',
      }}
        className="lg:translate-x-0 lg:static lg:transform-none"
      >
        {/* Logo */}
        <div style={{ padding: '20px 18px 16px', borderBottom: '1px solid rgba(255,255,255,.1)' }}>
          <h1 style={{ fontFamily: 'DM Serif Display, serif', color: '#fff', fontSize: 22, fontWeight: 400 }}>MessMetrics</h1>
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,.45)', letterSpacing: '1.5px', textTransform: 'uppercase', display: 'block', marginTop: 2 }}>Food Waste Tracker</span>
        </div>

        {/* Mess Selector */}
        <div style={{ padding: '12px 10px 4px' }}>
          <div style={{ background: 'rgba(255,255,255,.07)', borderRadius: 10, padding: '10px 12px', border: '1px solid rgba(255,255,255,.1)' }}>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,.4)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>Active Mess</div>
            <div style={{ position: 'relative' }}>
              <select
                value={activeMess?.id || ''}
                onChange={e => onMessChange(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: 13, width: '100%', cursor: 'pointer', outline: 'none', fontFamily: 'DM Sans, sans-serif', appearance: 'none' }}
              >
                {messes.length === 0 && <option value="">No mess joined yet</option>}
                {messes.map(m => <option key={m.id} value={m.id} style={{ background: '#1b4965' }}>{m.name}</option>)}
              </select>
              <ChevronDown size={12} style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,.5)', pointerEvents: 'none' }} />
            </div>
          </div>
        </div>

        {/* Nav */}
        <div style={{ padding: '8px 0 4px' }}>
          <div style={{ padding: '8px 14px', fontSize: 10, color: 'rgba(255,255,255,.35)', letterSpacing: '1.5px', textTransform: 'uppercase' }}>Navigation</div>
          {navItems.map(item => {
            const active = pathname === item.href
            const Icon = item.icon
            return (
              <Link key={item.href} href={item.href} onClick={onClose}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 14px', margin: '1px 8px', borderRadius: 8,
                  color: active ? '#fff' : 'rgba(255,255,255,.65)',
                  background: active ? 'rgba(255,255,255,.15)' : 'transparent',
                  fontWeight: active ? 500 : 400,
                  fontSize: 13.5,
                  textDecoration: 'none',
                  transition: 'all .15s',
                }}>
                <Icon size={15} />
                {item.label}
              </Link>
            )
          })}
        </div>

        <div style={{ flex: 1 }} />

        {/* Bottom */}
        <div style={{ padding: '8px' }}>
          <Link href="/settings" onClick={onClose}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 14px', borderRadius: 8,
              color: pathname === '/settings' ? '#fff' : 'rgba(255,255,255,.65)',
              background: pathname === '/settings' ? 'rgba(255,255,255,.15)' : 'transparent',
              fontSize: 13.5, textDecoration: 'none',
            }}>
            <Settings size={15} /> Settings
          </Link>
          <button onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 14px', borderRadius: 8,
              color: 'rgba(255,255,255,.55)', fontSize: 13.5,
              background: 'transparent', border: 'none', cursor: 'pointer',
              width: '100%', fontFamily: 'DM Sans, sans-serif',
            }}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}
