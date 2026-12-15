import React, { useMemo } from 'react'
import katex from 'katex'

export default function MathFormula({ latex, display = true, className = '' }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex || '', {
        displayMode: display,
        throwOnError: false,
        strict: false,
      })
    } catch {
      return latex || ''
    }
  }, [latex, display])

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
