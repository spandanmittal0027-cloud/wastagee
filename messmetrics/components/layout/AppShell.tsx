'use client'
import { useState, useEffect, createContext, useContext } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from './Sidebar'
import { createClient } from '@/lib/supabase-client'
import { Mess } from '@/types'
import { Menu, X } from 'lucide-react'
import { Toast } from '@/components/ui/Toast'

interface AppContextType {
  activeMess: Mess | null
  messes: Mess[]
  refreshMesses: () => Promise<void>
  showToast: (msg: string) => void
}

const AppContext = createContext<AppContextType>({
  activeMess: null, messes: [],
  refreshMesses: async () => {}, showToast: () => {}
})

export const useApp = () => useContext(AppContext)

export default function AppShell({ children, pageTitle }: { children: React.ReactNode; pageTitle?: string }) {
  const router = useRouter()
  const [messes, setMesses] = useState<Mess[]>([])
  const [activeMessId, setActiveMessId] = useState<string>('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState({ msg: '', show: false })
  const [userEmail, setUserEmail] = useState('')

  const activeMess = messes.find(m => m.id === activeMessId) || messes[0] || null

  const showToast = (msg: string) => {
    setToast({ msg, show: true })
    setTimeout(() => setToast(t => ({ ...t, show: false })), 2500)
  }

  const refreshMesses = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth/login'); return }
    setUserEmail(user.email || '')

    const { data } = await supabase
      .from('mess_members')
      .select('mess_id, messes(*)')
      .eq('user_id', user.id)

    if (data) {
      const ms = data.map((d: any) => d.messes).filter(Boolean) as Mess[]
      setMesses(ms)
      if (!activeMessId && ms.length > 0) setActiveMessId(ms[0].id)
    }
  }

  useEffect(() => { refreshMesses() }, [])

  // Persist active mess in localStorage
  useEffect(() => {
    if (activeMessId) localStorage.setItem('activeMessId', activeMessId)
  }, [activeMessId])
  useEffect(() => {
    const saved = localStorage.getItem('activeMessId')
    if (saved) setActiveMessId(saved)
  }, [])

  return (
    <AppContext.Provider value={{ activeMess, messes, refreshMesses, showToast }}>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar
          messes={messes}
          activeMess={activeMess}
          onMessChange={setActiveMessId}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, marginLeft: 0 }} className="lg:ml-56">
          {/* Topbar */}
          <div style={{
            padding: '14px 20px',
            background: '#fff',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            position: 'sticky', top: 0, zIndex: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={() => setSidebarOpen(s => !s)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', padding: 4, color: 'var(--text-muted)' }}
                className="lg:hidden">
                {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <div>
                <div style={{ fontSize: 15, fontWeight: 500 }}>{pageTitle}</div>
                {activeMess && <div style={{ fontSize: 11, color: 'var(--text-hint)' }}>{activeMess.name}</div>}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{
                fontSize: 11, background: 'var(--teal-pale)', color: 'var(--teal)',
                padding: '4px 10px', borderRadius: 20,
              }}>
                {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              {userEmail && (
                <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'none' }} className="sm:block">
                  {userEmail}
                </span>
              )}
            </div>
          </div>

          {/* Page content */}
          <main style={{ flex: 1, padding: '24px 20px', maxWidth: 1100, width: '100%', margin: '0 auto' }}>
            {children}
          </main>
        </div>
      </div>
      <Toast message={toast.msg} show={toast.show} onHide={() => setToast(t => ({ ...t, show: false }))} />
    </AppContext.Provider>
  )
}
