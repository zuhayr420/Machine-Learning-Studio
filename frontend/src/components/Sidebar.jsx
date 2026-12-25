import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutGrid,
  Database,
  SlidersHorizontal,
  Cpu,
  Play,
  Flag,
  Sun,
  Moon,
  Menu,
  X,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, code: '01' },
  { id: 'datasets', label: 'Dataset Explorer', icon: Database, code: '02' },
  { id: 'preprocessing', label: 'Preprocessing Studio', icon: SlidersHorizontal, code: '03' },
  { id: 'algorithms', label: 'Algorithm Explorer', icon: Cpu, code: '04' },
  { id: 'playground', label: 'Interactive Playground', icon: Play, code: '05' },
  { id: 'race', label: 'Algorithm Race', icon: Flag, code: '06' },
]

function SidebarContent({
  activePage,
  onSelect,
  health,
  activeDatasetName,
  theme,
  toggleTheme,
  showClose = false,
  onClose,
}) {
  const isOnline = health?.status === 'ok'

  return (
    <div className="flex flex-col justify-between h-full bg-black">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-5 py-5 lg:py-6 border-b border-neutral-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-6 h-6 shrink-0 bg-white text-black flex items-center justify-center font-mono text-xs font-bold">
              ML
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white uppercase truncate">
                ML Studio
              </div>
              <div className="text-[10px] font-mono text-neutral-400 tracking-widest uppercase truncate">
                Scientific Visualizer
              </div>
            </div>
          </div>
          {showClose && (
            <button
              onClick={onClose}
              aria-label="Close navigation menu"
              className="p-2 -mr-2 text-neutral-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="divide-y divide-neutral-800 border-b border-neutral-800">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={`w-full flex items-center justify-between px-5 py-3.5 min-h-[44px] text-left text-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-black font-medium'
                    : 'bg-black text-neutral-400 hover:text-white hover:bg-neutral-950'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isActive ? 'text-black' : 'text-neutral-600'
                  }`}
                >
                  {item.code}
                </span>
              </button>
            )
          })}
        </nav>

        <div className="px-5 py-4 border-b border-neutral-800">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 mb-1.5">
            Active Dataset
          </div>
          <div className="text-xs font-mono text-white truncate">
            {activeDatasetName || '—'}
          </div>
        </div>
      </div>

      <div className="border-t border-neutral-800 px-5 pt-4 safe-pb-4 space-y-3 shrink-0">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-3 py-2.5 min-h-[40px] border border-neutral-800 hover:border-white text-neutral-300 hover:text-white text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer"
        >
          <span>Theme</span>
          <span className="inline-flex items-center gap-1.5 text-white">
            {theme === 'dark' ? (
              <>
                <Sun className="w-3 h-3" />
                Light
              </>
            ) : (
              <>
                <Moon className="w-3 h-3" />
                Dark
              </>
            )}
          </span>
        </button>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              Backend Engine
            </span>
            <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase">
              <span
                className={`w-1.5 h-1.5 inline-block ${
                  isOnline ? 'bg-emerald-500' : 'bg-neutral-600'
                }`}
              />
              <span className={isOnline ? 'text-white' : 'text-neutral-500'}>
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </span>
          </div>
          <div className="text-[10px] font-mono text-neutral-600 tabular-nums">
            FastAPI · 127.0.0.1:8000
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Sidebar({ activePage, onNavigate, health, activeDatasetName }) {
  const isOnline = health?.status === 'ok'
  const { theme, toggleTheme } = useTheme()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const currentItem = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0]

  useEffect(() => {
    if (!drawerOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [drawerOpen])

  const handleSelect = (id) => {
    onNavigate(id)
    setDrawerOpen(false)
  }

  return (
    <>
      {/* Mobile / Tablet Sticky Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 border-b border-neutral-800 bg-black safe-pt">
        <div className="flex items-center justify-between py-3 gap-3 safe-px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="p-2 border border-neutral-800 text-neutral-200 hover:border-white hover:text-white cursor-pointer shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="w-6 h-6 shrink-0 bg-white text-black flex items-center justify-center font-mono text-[10px] font-bold">
              ML
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold tracking-tight text-white uppercase truncate">
                {currentItem.label}
              </div>
              <div className="text-[10px] font-mono text-neutral-500 uppercase truncate">
                {activeDatasetName || `Module ${currentItem.code}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              title={isOnline ? 'Backend Online' : 'Backend Offline'}
              className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-neutral-400 px-1.5"
            >
              <span
                className={`w-1.5 h-1.5 inline-block ${
                  isOnline ? 'bg-emerald-500' : 'bg-neutral-600'
                }`}
              />
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </span>
            <button
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 border border-neutral-800 text-neutral-200 hover:border-white hover:text-white cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 backdrop-blur-[2px]"
              style={{
                backgroundColor:
                  theme === 'light' ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.78)',
              }}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-[min(18rem,85vw)] max-w-full border-r border-neutral-800 bg-black safe-pt"
              style={{ height: '100dvh' }}
            >
              <SidebarContent
                activePage={activePage}
                onSelect={handleSelect}
                health={health}
                activeDatasetName={activeDatasetName}
                theme={theme}
                toggleTheme={toggleTheme}
                showClose
                onClose={() => setDrawerOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-neutral-800 bg-black flex-col sticky top-0 h-screen">
        <SidebarContent
          activePage={activePage}
          onSelect={onNavigate}
          health={health}
          activeDatasetName={activeDatasetName}
          theme={theme}
          toggleTheme={toggleTheme}
        />
      </aside>
    </>
  )
}
