import React, { useEffect, useRef } from 'react'
import Plotly from 'plotly.js-dist-min'
import { useTheme } from '../context/ThemeContext.jsx'

// Refined scientific palette (colorblind-aware, crisp on both #000 and #fff)
export const MONO_PALETTE = [
  '#3b82f6', // Cobalt Blue
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#ef4444', // Coral Red
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#ec4899', // Rose
  '#84cc16', // Lime
  '#14b8a6', // Teal
]

export const DATA_PALETTE = MONO_PALETTE

export const MONO_SYMBOLS = [
  'circle',
  'square',
  'triangle-up',
  'diamond',
  'cross',
  'x',
]

export const MONO_DASHES = ['solid', 'dash', 'dot', 'dashdot', 'longdash']

function buildBaseLayout(isLight) {
  const bg = isLight ? '#ffffff' : '#000000'
  const plotBg = isLight ? '#fafafa' : '#000000'
  const grid = isLight ? '#e5e5e5' : '#262626'
  const zero = isLight ? '#d4d4d4' : '#404040'
  const text = isLight ? '#525252' : '#a3a3a3'
  const title = isLight ? '#0a0a0a' : '#ffffff'

  return {
    paper_bgcolor: bg,
    plot_bgcolor: plotBg,
    font: {
      family: 'JetBrains Mono, ui-monospace, monospace',
      size: 11,
      color: text,
    },
    margin: { l: 52, r: 20, t: 32, b: 44 },
    xaxis: {
      gridcolor: grid,
      zerolinecolor: zero,
      linecolor: grid,
      tickcolor: grid,
      tickfont: { color: text, size: 10 },
      titlefont: { color: title, size: 11 },
    },
    yaxis: {
      gridcolor: grid,
      zerolinecolor: zero,
      linecolor: grid,
      tickcolor: grid,
      tickfont: { color: text, size: 10 },
      titlefont: { color: title, size: 11 },
    },
    legend: {
      bgcolor: bg,
      bordercolor: grid,
      borderwidth: 1,
      font: { color: isLight ? '#262626' : '#d4d4d4', size: 10 },
    },
    hoverlabel: {
      bgcolor: bg,
      bordercolor: isLight ? '#0a0a0a' : '#ffffff',
      font: { color: title, family: 'JetBrains Mono, monospace', size: 11 },
    },
  }
}

const DEFAULT_CONFIG = {
  displayModeBar: true,
  displaylogo: false,
  responsive: true,
  modeBarButtonsToRemove: ['lasso2d', 'select2d', 'sendDataToCloud'],
}

export default function PlotlyChart({ data, layout = {}, height = 300, config = {} }) {
  const containerRef = useRef(null)
  const { theme } = useTheme()
  const isLight = theme === 'light'

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const base = buildBaseLayout(isLight)
    const normalizedTitle = layout.title
      ? {
          ...layout.title,
          font: {
            ...(layout.title.font || {}),
            color: isLight ? '#0a0a0a' : '#ffffff',
          },
        }
      : undefined

    const mergedLayout = {
      ...base,
      ...layout,
      ...(normalizedTitle ? { title: normalizedTitle } : {}),
      height,
      margin: { ...base.margin, ...(layout.margin || {}) },
      xaxis: { ...base.xaxis, ...(layout.xaxis || {}) },
      yaxis: {
        ...base.yaxis,
        ...(layout.yaxis || {}),
        ...(layout.yaxis?.title
          ? {
              title:
                typeof layout.yaxis.title === 'string'
                  ? { text: layout.yaxis.title, font: { color: isLight ? '#0a0a0a' : '#ffffff' } }
                  : layout.yaxis.title,
            }
          : {}),
      },
      legend: { ...base.legend, ...(layout.legend || {}) },
    }

    if (mergedLayout.yaxis2) {
      mergedLayout.yaxis2 = {
        ...mergedLayout.yaxis2,
        tickfont: { color: isLight ? '#525252' : '#a3a3a3', size: 10 },
      }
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
  }, [data, layout, height, config, isLight])

  useEffect(() => {
    const el = containerRef.current
    return () => {
      if (el) Plotly.purge(el)
    }
  }, [])

  return <div ref={containerRef} className="w-full" style={{ height }} />
}
