import React, { useEffect, useRef, useState } from 'react'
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

function buildBaseLayout(isLight, isCompact) {
  const bg = isLight ? '#ffffff' : '#000000'
  const plotBg = isLight ? '#fafafa' : '#000000'
  const grid = isLight ? '#e5e5e5' : '#262626'
  const zero = isLight ? '#d4d4d4' : '#404040'
  const text = isLight ? '#525252' : '#a3a3a3'
  const title = isLight ? '#0a0a0a' : '#ffffff'

  return {
    paper_bgcolor: bg,
    plot_bgcolor: plotBg,
    hovermode: 'closest',
    font: {
      family: 'JetBrains Mono, ui-monospace, monospace',
      size: isCompact ? 10 : 11,
      color: text,
    },
    margin: isCompact
      ? { l: 42, r: 12, t: 32, b: 44 }
      : { l: 52, r: 20, t: 32, b: 44 },
    xaxis: {
      gridcolor: grid,
      zerolinecolor: zero,
      linecolor: grid,
      tickcolor: grid,
      automargin: true,
      tickfont: { color: text, size: isCompact ? 9 : 10 },
      titlefont: { color: title, size: isCompact ? 10 : 11 },
    },
    yaxis: {
      gridcolor: grid,
      zerolinecolor: zero,
      linecolor: grid,
      tickcolor: grid,
      automargin: true,
      tickfont: { color: text, size: isCompact ? 9 : 10 },
      titlefont: { color: title, size: isCompact ? 10 : 11 },
    },
    legend: {
      bgcolor: bg,
      bordercolor: grid,
      borderwidth: 1,
      font: { color: isLight ? '#262626' : '#d4d4d4', size: isCompact ? 9 : 10 },
      ...(isCompact ? { orientation: 'h', x: 0, y: -0.28, xanchor: 'left' } : {}),
    },
    hoverlabel: {
      bgcolor: bg,
      bordercolor: isLight ? '#0a0a0a' : '#ffffff',
      font: { color: title, family: 'JetBrains Mono, monospace', size: 11 },
    },
  }
}

function getIsCompact() {
  if (typeof window === 'undefined') return false
  return window.innerWidth < 640
}

function getIsTouch() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(pointer: coarse)').matches
}

export default function PlotlyChart({ data, layout = {}, height = 300, config = {} }) {
  const containerRef = useRef(null)
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const [isCompact, setIsCompact] = useState(getIsCompact)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const onChange = (e) => setIsCompact(e.matches)
    setIsCompact(mq.matches)
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const isTouch = getIsTouch()
    const base = buildBaseLayout(isLight, isCompact)
    const normalizedTitle = layout.title
      ? {
          ...layout.title,
          font: {
            ...(layout.title.font || {}),
            color: isLight ? '#0a0a0a' : '#ffffff',
            size: isCompact ? 10 : layout.title.font?.size ?? 11,
          },
        }
      : undefined

    const baseMargin = { ...base.margin, ...(layout.margin || {}) }
    if (isCompact) {
      baseMargin.l = Math.min(baseMargin.l, 44)
      baseMargin.r = Math.min(baseMargin.r, 14)
      if (!layout.legend) {
        baseMargin.b = Math.max(baseMargin.b, 56)
      }
    }

    const mergedLayout = {
      ...base,
      ...layout,
      ...(isTouch && layout.dragmode === undefined ? { dragmode: false } : {}),
      ...(normalizedTitle ? { title: normalizedTitle } : {}),
      height,
      margin: baseMargin,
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
        automargin: true,
        tickfont: { color: isLight ? '#525252' : '#a3a3a3', size: isCompact ? 9 : 10 },
      }
    }

    const defaultConfig = {
      displayModeBar: !isCompact && !isTouch,
      displaylogo: false,
      responsive: true,
      scrollZoom: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d', 'sendDataToCloud'],
    }

    Plotly.react(el, data, mergedLayout, { ...defaultConfig, ...config })

    let rafId = null
    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        if (el && el.isConnected && el.clientWidth > 0 && el.clientHeight > 0) {
          try {
            Plotly.Plots.resize(el)
          } catch {
            // ignore transient resize errors during route transitions in Safari
          }
        }
      })
    }

    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize)
      ro.observe(el)
    }
    window.addEventListener('orientationchange', handleResize)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      if (ro) ro.disconnect()
      window.removeEventListener('orientationchange', handleResize)
    }
  }, [data, layout, height, config, isLight, isCompact])

  useEffect(() => {
    const el = containerRef.current
    return () => {
      if (el) {
        try {
          Plotly.purge(el)
        } catch {
          // ignore
        }
      }
    }
  }, [])

  return <div ref={containerRef} className="w-full min-w-0" style={{ height }} />
}
