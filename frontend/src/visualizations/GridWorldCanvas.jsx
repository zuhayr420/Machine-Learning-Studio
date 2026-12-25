import React from 'react'
import { useTheme } from '../context/ThemeContext.jsx'

const ARROWS = ['↑', '↓', '←', '→']

export default function GridWorldCanvas({ env, step }) {
  const { theme } = useTheme()
  const isLight = theme === 'light'

  if (!env || !step) {
    return (
      <div className="h-[340px] flex items-center justify-center font-mono text-xs text-neutral-500">
        Loading GridWorld environment...
      </div>
    )
  }

  const { rows, cols, start, goal, hazard, walls } = env
  const wallSet = new Set((walls || []).map(([r, c]) => `${r},${c}`))
  const isAgent = (r, c) => step.agent[0] === r && step.agent[1] === c
  const isGoal = (r, c) => goal[0] === r && goal[1] === c
  const isHazard = (r, c) => hazard[0] === r && hazard[1] === c
  const isStart = (r, c) => start[0] === r && start[1] === c

  const qMax = step.q_max || []
  const policy = step.policy || []
  const flatVals = qMax.flat()
  const maxVal = Math.max(0.01, ...flatVals.map((v) => Math.max(0, v)))

  return (
    <div className="flex flex-col items-center justify-center py-4 px-2 w-full">
      <div className="w-full overflow-x-auto flex justify-center">
        <div
          className="grid border-t border-l border-neutral-800 shrink-0"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(56px, 84px))` }}
        >
          {Array.from({ length: rows }).flatMap((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const key = `${r},${c}`
              const wall = wallSet.has(key)
              const agent = isAgent(r, c)
              const gCell = isGoal(r, c)
              const hCell = isHazard(r, c)
              const sCell = isStart(r, c)
              const qv = qMax?.[r]?.[c] ?? 0
              const pIdx = policy?.[r]?.[c] ?? 0
              const intensity = Math.max(0, Math.min(1, qv / maxVal))

              let bgStyle = isLight ? '#ffffff' : '#000000'
              let fgStyle = isLight ? '#262626' : '#d4d4d4'

              if (wall) {
                bgStyle = isLight ? '#e5e5e5' : '#1f1f1f'
                fgStyle = isLight ? '#737373' : '#525252'
              } else if (agent) {
                bgStyle = '#3b82f6'
                fgStyle = '#ffffff'
              } else if (gCell) {
                bgStyle = isLight ? '#d1fae5' : '#064e3b'
                fgStyle = isLight ? '#065f46' : '#a7f3d0'
              } else if (hCell) {
                bgStyle = isLight ? '#fee2e2' : '#450a0a'
                fgStyle = isLight ? '#991b1b' : '#fca5a5'
              } else if (qv > 0) {
                const alpha = (0.08 + intensity * 0.34).toFixed(2)
                bgStyle = `rgba(16, 185, 129, ${alpha})`
                fgStyle = isLight ? '#064e3b' : '#d1fae5'
              }

              return (
                <div
                  key={key}
                  style={{ backgroundColor: bgStyle, color: fgStyle }}
                  className="h-[58px] sm:h-[68px] border-r border-b border-neutral-800 flex flex-col items-center justify-between p-1 sm:p-1.5 font-mono tabular-nums transition-colors"
                >
                  <div className="w-full flex justify-between text-[8px] sm:text-[9px] uppercase opacity-80">
                    <span>
                      {wall
                        ? 'WALL'
                        : gCell
                        ? 'GOAL'
                        : hCell
                        ? 'PIT'
                        : sCell
                        ? 'START'
                        : `${r},${c}`}
                    </span>
                    {gCell && <span>+10</span>}
                    {hCell && <span>-10</span>}
                  </div>

                  <div className="text-sm sm:text-base font-bold leading-none">
                    {wall ? '▪' : agent ? 'A' : gCell ? '★' : hCell ? '×' : ARROWS[pIdx]}
                  </div>

                  <div className="text-[8px] sm:text-[9px] opacity-85">
                    {wall ? '—' : `Q=${qv.toFixed(2)}`}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-4 text-[10px] font-mono text-neutral-500 uppercase">
        <span className="text-blue-500">[A] Agent</span>
        <span className="text-emerald-500">[★] Goal +10</span>
        <span className="text-red-500">[×] Hazard -10</span>
        <span>[▪] Wall</span>
        <span>[↑↓←→] Greedy Policy</span>
      </div>
    </div>
  )
}
