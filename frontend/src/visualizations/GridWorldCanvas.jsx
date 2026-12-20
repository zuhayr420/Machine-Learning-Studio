import React from 'react'

const ARROWS = ['↑', '↓', '←', '→']

export default function GridWorldCanvas({ env, step }) {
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
    <div className="flex flex-col items-center justify-center py-4 px-2">
      <div
        className="grid border-t border-l border-neutral-800"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(64px, 84px))` }}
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

            let bgStyle = '#000000'
            let fgClass = 'text-neutral-300'

            if (wall) {
              bgStyle = '#1f1f1f'
              fgClass = 'text-neutral-600'
            } else if (agent) {
              bgStyle = '#ffffff'
              fgClass = 'text-black'
            } else if (gCell) {
              bgStyle = '#262626'
              fgClass = 'text-white'
            } else if (hCell) {
              bgStyle = '#171717'
              fgClass = 'text-neutral-400'
            } else if (qv > 0) {
              const shade = Math.round(intensity * 55)
              bgStyle = `rgb(${shade},${shade},${shade})`
            }

            return (
              <div
                key={key}
                style={{ backgroundColor: bgStyle }}
                className={`h-[68px] border-r border-b border-neutral-800 flex flex-col items-center justify-between p-1.5 font-mono tabular-nums transition-colors ${fgClass}`}
              >
                <div className="w-full flex justify-between text-[9px] uppercase opacity-70">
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

                <div className="text-base font-bold leading-none">
                  {wall ? '▪' : agent ? 'A' : gCell ? '★' : hCell ? '×' : ARROWS[pIdx]}
                </div>

                <div className="text-[9px] opacity-80">
                  {wall ? '—' : `Q=${qv.toFixed(2)}`}
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 mt-4 text-[10px] font-mono text-neutral-500 uppercase">
        <span>[A] Agent</span>
        <span>[★] Goal +10</span>
        <span>[×] Hazard -10</span>
        <span>[▪] Wall</span>
        <span>[↑↓←→] Greedy Policy</span>
      </div>
    </div>
  )
}
