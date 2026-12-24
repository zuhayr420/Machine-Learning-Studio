import React from 'react'
import {
  LayoutGrid,
  Database,
  SlidersHorizontal,
  Cpu,
  Play,
  Flag,
  Sun,
  Moon,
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

export default function Sidebar({ activePage, onNavigate, health, activeDatasetName }) {
  const isOnline = health?.status === 'ok'
  const { theme, toggleTheme } = useTheme()

  return (
    <aside className="w-64 shrink-0 border-r border-neutral-800 bg-black flex flex-col justify-between min-h-screen sticky top-0 h-screen">
      <div>
        <div className="px-5 py-6 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 bg-white text-black flex items-center justify-center font-mono text-xs font-bold">
              ML
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-white uppercase">
                ML Studio
              </div>
              <div className="text-[10px] font-mono text-neutral-400 tracking-widest uppercase">
                Scientific Visualizer
              </div>
            </div>
          </div>
        </div>

        <nav className="divide-y divide-neutral-800 border-b border-neutral-800">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-5 py-3.5 text-left text-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-black font-medium'
                    : 'bg-black text-neutral-400 hover:text-white hover:bg-neutral-950'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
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

      <div className="border-t border-neutral-800 px-5 py-4 space-y-3">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 border border-neutral-800 hover:border-white text-neutral-300 hover:text-white text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer"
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
    </aside>
  )
}
