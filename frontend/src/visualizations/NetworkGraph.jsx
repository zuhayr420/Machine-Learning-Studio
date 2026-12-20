import React from 'react'

export default function NetworkGraph({ architecture = [2, 6, 4, 1], weights = [], activations = [], height = 310 }) {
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
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ maxHeight: height }}>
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
              const strokeWidth = 0.5 + mag * 2.4
              const isPos = w >= 0
              return (
                <line
                  key={`${lIdx}-${fromIdx}-${toIdx}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isPos ? '#ffffff' : '#737373'}
                  strokeOpacity={0.18 + mag * 0.72}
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
            const fillHex = (() => {
              const c = Math.round(norm * 255)
              return `rgb(${c},${c},${c})`
            })()
            const textColor = norm > 0.55 ? '#000000' : '#ffffff'
            return (
              <g key={`n-${lIdx}-${nIdx}`}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={14}
                  fill={fillHex}
                  stroke="#ffffff"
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
            fill="#737373"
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
