import React, { useEffect, useRef } from 'react'
import Plotly from 'plotly.js-dist-min'

export const MONO_PALETTE = [
  '#ffffff',
  '#a3a3a3',
  '#737373',
  '#e5e5e5',
  '#525252',
  '#d4d4d4',
]

export const MONO_SYMBOLS = [
  'circle',
  'square-open',
  'triangle-up',
  'cross-thin',
  'diamond-open',
  'x-thin',
]

export const MONO_DASHES = ['solid', 'dash', 'dot', 'dashdot', 'longdash']

const BASE_LAYOUT = {
  paper_bgcolor: '#000000',
  plot_bgcolor: '#000000',
  font: {
    family: 'JetBrains Mono, ui-monospace, monospace',
    size: 11,
    color: '#a3a3a3',
  },
  margin: { l: 52, r: 20, t: 32, b: 44 },
  xaxis: {
    gridcolor: '#262626',
    zerolinecolor: '#404040',
    linecolor: '#262626',
    tickcolor: '#262626',
    tickfont: { color: '#a3a3a3', size: 10 },
    titlefont: { color: '#ffffff', size: 11 },
  },
  yaxis: {
    gridcolor: '#262626',
    zerolinecolor: '#404040',
    linecolor: '#262626',
    tickcolor: '#262626',
    tickfont: { color: '#a3a3a3', size: 10 },
    titlefont: { color: '#ffffff', size: 11 },
  },
  legend: {
    bgcolor: '#000000',
    bordercolor: '#262626',
    borderwidth: 1,
    font: { color: '#d4d4d4', size: 10 },
  },
  hoverlabel: {
    bgcolor: '#000000',
    bordercolor: '#ffffff',
    font: { color: '#ffffff', family: 'JetBrains Mono, monospace', size: 11 },
  },
}

const DEFAULT_CONFIG = {
  displayModeBar: true,
  displaylogo: false,
  responsive: true,
  modeBarButtonsToRemove: ['lasso2d', 'select2d', 'sendDataToCloud'],
}

export default function PlotlyChart({ data, layout = {}, height = 300, config = {} }) {
  const containerRef = useRef(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const mergedLayout = {
      ...BASE_LAYOUT,
      ...layout,
      height,
      margin: { ...BASE_LAYOUT.margin, ...(layout.margin || {}) },
      xaxis: { ...BASE_LAYOUT.xaxis, ...(layout.xaxis || {}) },
      yaxis: { ...BASE_LAYOUT.yaxis, ...(layout.yaxis || {}) },
      legend: { ...BASE_LAYOUT.legend, ...(layout.legend || {}) },
    }

    Plotly.react(el, data, mergedLayout, { ...DEFAULT_CONFIG, ...config })

    const handleResize = () => {
      if (el) Plotly.Plots.resize(el)
    }
    const ro = new ResizeObserver(handleResize)
    ro.observe(el)

    return () => {
      ro.disconnect()
    }
  }, [data, layout, height, config])

  useEffect(() => {
    const el = containerRef.current
    return () => {
      if (el) Plotly.purge(el)
    }
  }, [])

  return <div ref={containerRef} className="w-full" style={{ height }} />
}
