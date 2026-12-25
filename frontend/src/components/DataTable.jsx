import React from 'react'

export default function DataTable({ columns, rows, maxHeight = 'max-h-96', emptyText = 'No rows available.' }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="px-5 py-8 text-center text-xs font-mono text-neutral-500 border border-neutral-800">
        {emptyText}
      </div>
    )
  }

  const cols = columns && columns.length > 0 ? columns : Object.keys(rows[0])

  return (
    <div className={`overflow-auto overscroll-x-contain border border-neutral-800 ${maxHeight}`}>
      <table className="w-full text-left border-collapse font-mono text-[11px] sm:text-xs tabular-nums">
        <thead className="sticky top-0 bg-black z-10 border-b border-neutral-800">
          <tr>
            <th className="px-2.5 sm:px-3 py-2 text-[10px] uppercase tracking-wider text-neutral-500 border-r border-neutral-800 font-normal">
              #
            </th>
            {cols.map((col) => (
              <th
                key={col}
                className="px-2.5 sm:px-3 py-2 text-[10px] uppercase tracking-wider text-neutral-300 border-r border-neutral-800 last:border-r-0 whitespace-nowrap font-medium"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-800">
          {rows.map((row, idx) => (
            <tr key={idx} className="hover:bg-neutral-950">
              <td className="px-2.5 sm:px-3 py-1.5 text-neutral-600 border-r border-neutral-800">
                {idx + 1}
              </td>
              {cols.map((col) => {
                const val = row[col]
                const isNull = val === null || val === undefined || val === ''
                return (
                  <td
                    key={col}
                    className={`px-2.5 sm:px-3 py-1.5 border-r border-neutral-800 last:border-r-0 whitespace-nowrap ${
                      isNull ? 'text-neutral-600 italic' : 'text-neutral-200'
                    }`}
                  >
                    {isNull ? 'null' : String(val)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
