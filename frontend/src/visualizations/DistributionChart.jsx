import React from 'react'
import PlotlyChart from './PlotlyChart.jsx'
import { useTheme } from '../context/ThemeContext.jsx'

export default function DistributionChart({ distribution, height = 280 }) {
  const { theme } = useTheme()
  const isLight = theme === 'light'

  if (!distribution) {
    return (
      <div className="border border-neutral-800 h-[280px] flex items-center justify-center text-xs font-mono text-neutral-500">
        Select a feature to inspect its distribution.
      </div>
    )
  }

  const isNumerical = distribution.kind === 'numerical'

  const trace = {
    type: 'bar',
    x: distribution.labels,
    y: distribution.counts,
    customdata: distribution.ranges,
    marker: {
      color: '#3b82f6',
      line: {
        color: isLight ? '#ffffff' : '#000000',
        width: 1,
      },
    },
    hovertemplate: isNumerical
      ? 'Bin: %{customdata}<br>Count: %{y}<extra></extra>'
      : 'Value: %{x}<br>Count: %{y}<extra></extra>',
  }

  const layout = {
    title: {
      text: `${distribution.column.toUpperCase()} (${distribution.kind.toUpperCase()})`,
      font: { color: '#ffffff', size: 11, family: 'JetBrains Mono, monospace' },
      x: 0.01,
      xanchor: 'left',
    },
    bargap: isNumerical ? 0.05 : 0.25,
    xaxis: {
      title: { text: isNumerical ? 'Value Bin' : 'Category' },
      type: isNumerical ? 'category' : 'category',
      tickangle: distribution.labels.length > 10 ? -35 : 0,
    },
    yaxis: {
      title: { text: 'Frequency' },
    },
    margin: { l: 50, r: 16, t: 36, b: distribution.labels.length > 10 ? 64 : 44 },
  }

  return (
    <div className="border border-neutral-800 bg-black">
      <PlotlyChart data={[trace]} layout={layout} height={height} />
      <div className="grid grid-cols-3 divide-x divide-neutral-800 border-t border-neutral-800 font-mono text-xs tabular-nums">
        <div className="px-3 py-2 sm:px-4 sm:py-2.5 min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-neutral-500">Min</div>
          <div className="text-white mt-0.5 truncate">{distribution.stats?.min ?? '—'}</div>
        </div>
        <div className="px-3 py-2 sm:px-4 sm:py-2.5 min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-neutral-500">Median</div>
          <div className="text-white mt-0.5 truncate">{distribution.stats?.median ?? '—'}</div>
        </div>
        <div className="px-3 py-2 sm:px-4 sm:py-2.5 min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-neutral-500">Max</div>
          <div className="text-white mt-0.5 truncate">{distribution.stats?.max ?? '—'}</div>
        </div>
      </div>
    </div>
  )
}
