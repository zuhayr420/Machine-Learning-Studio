import React, { useEffect, useState } from 'react'
import { ArrowRight, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import StatCell from '../components/StatCell.jsx'
import { api } from '../services/api.js'

export default function Dashboard({ health, activeDataset, datasetCount, onNavigate }) {
  const [experiments, setExperiments] = useState([])
  const isOnline = health?.status === 'ok'

  const loadExperiments = () => {
    api
      .listExperiments(12)
      .then((res) => setExperiments(res.experiments || []))
      .catch(() => {})
  }

  useEffect(() => {
    loadExperiments()
  }, [])

  const handleDelete = async (id) => {
    try {
      await api.deleteExperiment(id)
      loadExperiments()
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        index="01"
        title="Dashboard"
        subtitle="System telemetry, active dataset profile, algorithm registry status, and recent SQLite experiment history."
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
          label="Registered Algorithms"
          value={health?.algorithm_count ?? 37}
          sub="7 ML Paradigms"
        />
        <StatCell
          label="Logged Experiments"
          value={experiments.length}
          sub={`Datasets available: ${datasetCount ?? 10}`}
        />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-800 border-b border-neutral-800">
        <div className="p-4 sm:p-6 lg:p-8 space-y-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
            Interactive Laboratory
          </div>
          <h2 className="text-base font-medium text-white">Trace Algorithms Step-by-Step</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Inspect per-epoch gradient descent, K-Means Voronoi centroids and Elbow curve,
            Decision Tree Gini/Entropy splits, PyTorch MLP weights & backprop, and GridWorld
            Q-Learning/SARSA agents alongside live KaTeX equations.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('playground')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-xs font-mono uppercase tracking-wider hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Open Playground
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('race')}
              className="inline-flex items-center gap-2 px-4 py-2 border border-white text-white text-xs font-mono uppercase tracking-wider hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              Run Algorithm Race
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 space-y-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
            Module Readiness
          </div>
          <div className="divide-y divide-neutral-800 border border-neutral-800 font-mono text-xs">
            {[
              ['01', 'Dataset Manager & Profiler', 'ONLINE', 'datasets'],
              ['02', 'Preprocessing Engine', 'ONLINE', 'preprocessing'],
              ['03', 'Centralized Algorithm Registry', 'ONLINE', 'algorithms'],
              ['04', 'Interactive Playground (Math Lab)', 'ONLINE', 'playground'],
              ['05', 'PyTorch MLP & GridWorld RL', 'ONLINE', 'playground'],
              ['06', 'Evaluation, SQLite & Race', 'ONLINE', 'race'],
            ].map(([idx, name, state, nav]) => (
              <button
                key={idx}
                onClick={() => onNavigate(nav)}
                className="w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-2.5 hover:bg-neutral-950 text-left cursor-pointer"
              >
                <span className="text-neutral-300 truncate">
                  <span className="text-neutral-600 mr-2.5 sm:mr-3">{idx}</span>
                  {name}
                </span>
                <span className="text-white text-[10px] shrink-0">{state}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SQLite Recent Experiments */}
      <section className="p-4 sm:p-6 lg:p-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              SQLite · ml_studio.db
            </div>
            <h2 className="text-sm font-medium text-white mt-0.5">Recent Experiment Runs</h2>
          </div>
          <button
            onClick={loadExperiments}
            className="text-[10px] font-mono uppercase text-neutral-400 hover:text-white underline cursor-pointer"
          >
            Refresh
          </button>
        </div>

        {experiments.length === 0 ? (
          <div className="border border-neutral-800 p-8 text-center font-mono text-xs text-neutral-500">
            No experiments logged yet. Run an evaluation or Algorithm Race to persist results.
          </div>
        ) : (
          <div className="overflow-auto overscroll-x-contain border border-neutral-800">
            <table className="w-full text-left border-collapse font-mono text-[11px] sm:text-xs tabular-nums">
              <thead className="border-b border-neutral-800 bg-black">
                <tr>
                  {['ID', 'Type', 'Algorithm', 'Dataset', 'Task', 'Key Metric', 'Time (ms)', 'Timestamp', ''].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2 text-[10px] uppercase tracking-wider text-neutral-500 border-r border-neutral-800 last:border-r-0 font-normal whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {experiments.map((exp) => {
                  const primaryMetric =
                    exp.task === 'regression'
                      ? `R²=${exp.metrics?.r2 ?? '—'}`
                      : exp.task === 'clustering'
                      ? `Sil=${exp.metrics?.silhouette ?? '—'}`
                      : `Acc=${exp.metrics?.accuracy ?? '—'}`
                  return (
                    <tr key={exp.id} className="hover:bg-neutral-950">
                      <td className="px-3 py-2 border-r border-neutral-800 text-neutral-500">
                        #{exp.id}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800 uppercase text-[10px]">
                        {exp.kind}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800 text-white whitespace-nowrap">
                        {exp.algorithm_name}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800 text-neutral-300 whitespace-nowrap">
                        {exp.dataset_name}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800 uppercase text-[10px] text-neutral-400">
                        {exp.task}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800 text-white whitespace-nowrap">
                        {primaryMetric}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800 text-neutral-300">
                        {exp.execution_time_ms}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800 text-neutral-500 whitespace-nowrap">
                        {exp.created_at.replace('T', ' ').replace('+00:00', '')}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          onClick={() => handleDelete(exp.id)}
                          title="Delete record"
                          className="text-neutral-600 hover:text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
