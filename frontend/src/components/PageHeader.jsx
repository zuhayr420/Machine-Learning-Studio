import React from 'react'

export default function PageHeader({ index, title, subtitle, actions }) {
  return (
    <header className="border-b border-neutral-800 px-8 py-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 bg-black">
      <div>
        <div className="text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-1.5">
          Module {index}
        </div>
        <h1 className="text-2xl font-medium tracking-tight text-white">{title}</h1>
        {subtitle && (
          <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </header>
  )
}
