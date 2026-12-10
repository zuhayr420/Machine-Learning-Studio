import React from 'react'

export default function StatCell({ label, value, sub, className = '' }) {
  return (
    <div className={`px-5 py-4 bg-black ${className}`}>
      <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
        {label}
      </div>
      <div className="text-xl font-mono tabular-nums text-white mt-1 font-medium">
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
