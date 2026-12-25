import React from 'react'

export default function StatCell({ label, value, sub, className = '' }) {
  return (
    <div className={`px-3.5 py-3 sm:px-5 sm:py-4 bg-black min-w-0 ${className}`}>
      <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 truncate">
        {label}
      </div>
      <div className="text-lg sm:text-xl font-mono tabular-nums text-white mt-1 font-medium truncate">
        {value ?? '—'}
      </div>
      {sub && (
        <div className="text-[11px] font-mono text-neutral-500 mt-0.5 truncate">
          {sub}
        </div>
      )}
    </div>
  )
}
