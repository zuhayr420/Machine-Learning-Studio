import React from 'react'
import { useTheme } from '../context/ThemeContext.jsx'

export default function NetworkGraph({ architecture = [2, 6, 4, 1], weights = [], activations = [], height = 310 }) {
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const width = 640
  const padX = 76
  const padY = 44
  const nLayers = architecture.length

  const positions = architecture.map((count, lIdx) => {
    const x =
      nLayers === 1
        ? width / 2
        : padX + (lIdx / (nLayers - 1)) * (width - padX * 2)
    const usableH = height - padY * 2
    return Array.from({ length: count }, (_, i) => {
      const y =
        count === 1
          ? height / 2
          : padY + (i / (count - 1)) * usableH
      return { x, y }
    })
  })

  const layerLabel = (idx) => {
    if (idx === 0) return 'INPUT'
    if (idx === nLayers - 1) return 'OUTPUT'
    return `H${idx}`
  }

  return (
    <div className="bg-black w-full flex items-center justify-center overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        style={{ maxHeight: height }}
      >
        {/* Connections */}
        {weights.map((mat, lIdx) => {
          const fromNodes = positions[lIdx] || []
          const toNodes = positions[lIdx + 1] || []
          return mat.flatMap((row, toIdx) =>
            row.map((w, fromIdx) => {
              const a = fromNodes[fromIdx]
              const b = toNodes[toIdx]
              if (!a || !b) return null
              const mag = Math.min(1, Math.abs(w) / 2.2)
              const strokeWidth = 0.6 + mag * 2.4
              const isPos = w >= 0
              return (
                <line
                  key={`${lIdx}-${fromIdx}-${toIdx}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isPos ? '#10b981' : '#ef4444'}
                  strokeOpacity={0.22 + mag * 0.72}
                  strokeWidth={strokeWidth}
                  strokeDasharray={isPos ? undefined : '4 3'}
                />
              )
            })
          )
        })}

        {/* Neurons */}
        {positions.map((layerNodes, lIdx) =>
          layerNodes.map((pos, nIdx) => {
            const act = activations?.[lIdx]?.[nIdx] ?? 0
            const norm = Math.max(0, Math.min(1, (act + 1) / 2))
            // Soft cobalt-blue fill scaling by activation
            const r = Math.round(isLight ? 245 - norm * 186 : 15 + norm * 44)
            const g = Math.round(isLight ? 247 - norm * 117 : 23 + norm * 107)
            const b = Math.round(isLight ? 255 - norm * 9 : 42 + norm * 204)
            const fillHex = `rgb(${r},${g},${b})`
            const textColor = isLight
              ? norm > 0.55
                ? '#ffffff'
                : '#0a0a0a'
              : norm > 0.65
              ? '#000000'
              : '#ffffff'
            return (
              <g key={`n-${lIdx}-${nIdx}`}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={14}
                  fill={fillHex}
                  stroke={isLight ? '#1e3a8a' : '#93c5fd'}
                  strokeWidth={1.25}
                />
                <text
                  x={pos.x}
                  y={pos.y + 3.5}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {act.toFixed(1)}
                </text>
              </g>
            )
          })
        )}

        {/* Layer labels */}
        {positions.map((layerNodes, lIdx) => (
          <text
            key={`lbl-${lIdx}`}
            x={layerNodes[0]?.x || 0}
            y={height - 12}
            textAnchor="middle"
            fill={isLight ? '#525252' : '#737373'}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="1.5"
          >
            {layerLabel(lIdx)} ({architecture[lIdx]})
          </text>
        ))}
      </svg>
    </div>
  )
}
