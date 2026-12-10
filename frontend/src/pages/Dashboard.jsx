import React from 'react'
import { ArrowRight } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import StatCell from '../components/StatCell.jsx'

export default function Dashboard({ health, activeDataset, datasetCount, onNavigate }) {
  const isOnline = health?.status === 'ok'

  return (
    <div className="flex flex-col min-h-screen">
      <PageHeader
        index="01"
        title="Dashboard"
        subtitle="System telemetry, active dataset summary, and quick access to ML Studio modules."
      />

      <section className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-neutral-800 border-b border-neutral-800">
        <StatCell
          label="Engine Status"
          value={isOnline ? 'ONLINE' : 'OFFLINE'}
          sub="FastAPI · CORS 5173"
        />
        <StatCell
          label="Active Dataset"
          value={activeDataset?.name || '—'}
          sub={
            activeDataset
              ? `${activeDataset.shape.rows} rows × ${activeDataset.shape.columns} cols`
              : 'Loading...'
          }
        />
        <StatCell
          label="Available Datasets"
          value={datasetCount ?? 10}
          sub="Built-in + Synthetic + CSV"
        />
        <StatCell
          label="Missing Cells"
          value={activeDataset?.missing_cells ?? 0}
          sub={activeDataset ? `Task: ${activeDataset.task_hint}` : ''}
        />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-800 border-b border-neutral-800">
        <div className="p-8 space-y-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
            Quick Start
          </div>
          <h2 className="text-base font-medium text-white">Explore & Profile Data</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Load Iris, Wine, Breast Cancer, Diabetes, California Housing, Digits, generate
            synthetic manifolds (Moons, Circles, Blobs, Linear), or upload custom CSV files
            with instant schema detection and monochrome distribution charts.
          </p>
          <button
            onClick={() => onNavigate('datasets')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-xs font-mono uppercase tracking-wider hover:bg-neutral-200 transition-colors cursor-pointer"
          >
            Open Dataset Explorer
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-8 space-y-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
            Pipeline Architecture
          </div>
          <div className="divide-y divide-neutral-800 border border-neutral-800 font-mono text-xs">
            {[
              ['01', 'Dataset Manager', 'ACTIVE'],
              ['02', 'Preprocessing Engine', 'PENDING'],
              ['03', 'Algorithm Registry', 'PENDING'],
              ['04', 'Interactive Playground', 'PENDING'],
              ['05', 'Deep Learning & RL', 'PENDING'],
              ['06', 'Evaluation & Race', 'PENDING'],
            ].map(([idx, name, state]) => (
              <div key={idx} className="flex items-center justify-between px-4 py-2.5">
                <span className="text-neutral-300">
                  <span className="text-neutral-600 mr-3">{idx}</span>
                  {name}
                </span>
                <span className={state === 'ACTIVE' ? 'text-white' : 'text-neutral-600'}>
                  {state}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
