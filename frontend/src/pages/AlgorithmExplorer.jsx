import React, { useEffect, useState } from 'react'
import { Play, Zap } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import MathFormula from '../components/MathFormula.jsx'
import PlotlyChart, { MONO_PALETTE, MONO_SYMBOLS } from '../visualizations/PlotlyChart.jsx'
import { api } from '../services/api.js'

export default function AlgorithmExplorer({ activeDataset, onOpenPlayground }) {
  const [categories, setCategories] = useState({})
  const [algorithms, setAlgorithms] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [selectedAlgo, setSelectedAlgo] = useState(null)
  const [runResult, setRunResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .listAlgorithms('all')
      .then((res) => {
        setCategories(res.categories || {})
        setAlgorithms(res.algorithms || [])
        if (!selectedAlgo && res.algorithms?.length) {
          setSelectedAlgo(res.algorithms[0])
        }
      })
      .catch((err) => setError(err.message))
  }, [])

  const filtered =
    activeCategory === 'all'
      ? algorithms
      : algorithms.filter((a) => a.category === activeCategory)

  const handleRun = async (algo) => {
    if (!algo) return
    setLoading(true)
    setError('')
    setRunResult(null)
    try {
      const res = await api.runAlgorithm(algo.id, {
        dataset_id: activeDataset?.id || null,
        params: algo.default_params || {},
      })
      setRunResult(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        index="04"
        title="Algorithm Explorer"
        subtitle={`Centralized registry of ${algorithms.length} algorithms across 7 ML paradigms with mathematical formulations and instant execution.`}
      />

      {/* Category Filter Bar */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap border-b border-neutral-800 divide-x divide-neutral-800 bg-black">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-4 py-2.5 text-[11px] font-mono uppercase cursor-pointer shrink-0 whitespace-nowrap ${
            activeCategory === 'all'
              ? 'bg-white text-black font-medium'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          All ({algorithms.length})
        </button>
        {Object.entries(categories).map(([key, label]) => {
          const count = algorithms.filter((a) => a.category === key).length
          return (
            <button
              key={key}
              onClick={() => setActiveCategory(key)}
              className={`px-4 py-2.5 text-[11px] font-mono uppercase cursor-pointer shrink-0 whitespace-nowrap ${
                activeCategory === key
                  ? 'bg-white text-black font-medium'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {label} ({count})
            </button>
          )
        })}
      </div>

      {error && (
        <div className="px-4 sm:px-8 py-3 border-b border-neutral-800 bg-neutral-950 font-mono text-xs text-white break-words">
          ERROR · {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-neutral-800 flex-1">
        {/* Left: Catalog List */}
        <div className="xl:col-span-5 divide-y divide-neutral-800 max-h-[340px] xl:max-h-[calc(100dvh-140px)] overflow-auto">
          {filtered.map((algo) => {
            const isSelected = selectedAlgo?.id === algo.id
            return (
              <button
                key={algo.id}
                onClick={() => {
                  setSelectedAlgo(algo)
                  setRunResult(null)
                  setError('')
                }}
                className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white text-black'
                    : 'bg-black text-neutral-200 hover:bg-neutral-950'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium">{algo.name}</div>
                    <div
                      className={`text-[10px] font-mono uppercase mt-0.5 ${
                        isSelected ? 'text-neutral-700' : 'text-neutral-500'
                      }`}
                    >
                      {categories[algo.category] || algo.category}
                    </div>
                  </div>
                  {algo.playground_id && (
                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 border shrink-0 ${
                        isSelected
                          ? 'border-black text-black'
                          : 'border-neutral-700 text-neutral-300'
                      }`}
                    >
                      Playground
                    </span>
                  )}
                </div>
                <p
                  className={`text-[11px] mt-1.5 leading-snug ${
                    isSelected ? 'text-neutral-700' : 'text-neutral-500'
                  }`}
                >
                  {algo.description}
                </p>
              </button>
            )
          })}
        </div>

        {/* Right: Detail Panel */}
        <div className="xl:col-span-7 divide-y divide-neutral-800">
          {selectedAlgo ? (
            <>
              <div className="p-4 sm:p-6 lg:p-8 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                      {categories[selectedAlgo.category] || selectedAlgo.category}
                    </div>
                    <h2 className="text-lg sm:text-xl font-medium text-white mt-1">
                      {selectedAlgo.name}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedAlgo.playground_id && (
                      <button
                        onClick={() => onOpenPlayground(selectedAlgo.playground_id)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black hover:bg-neutral-200 text-xs font-mono uppercase cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Open in Playground
                      </button>
                    )}
                    {!['neural_networks', 'reinforcement_learning'].includes(
                      selectedAlgo.category
                    ) && (
                      <button
                        onClick={() => handleRun(selectedAlgo)}
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-4 py-2 border border-white text-white hover:bg-white hover:text-black text-xs font-mono uppercase cursor-pointer disabled:opacity-50"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        {loading ? 'Running...' : 'Run on Active Dataset'}
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-neutral-400 leading-relaxed">
                  {selectedAlgo.description}
                </p>

                <div className="border border-neutral-800 p-4 sm:p-5 bg-black overflow-hidden">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 mb-3">
                    Core Mathematical Objective
                  </div>
                  <MathFormula latex={selectedAlgo.formula} display={true} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-800 border border-neutral-800 font-mono text-xs">
                  <div className="p-3.5 min-w-0">
                    <div className="text-[10px] text-neutral-500 uppercase">Registry ID</div>
                    <div className="text-white mt-1 truncate">{selectedAlgo.id}</div>
                  </div>
                  <div className="p-3.5 min-w-0">
                    <div className="text-[10px] text-neutral-500 uppercase">Complexity</div>
                    <div className="text-white mt-1 break-words">{selectedAlgo.complexity}</div>
                  </div>
                  <div className="p-3.5 min-w-0">
                    <div className="text-[10px] text-neutral-500 uppercase">Active Dataset</div>
                    <div className="text-white mt-1 truncate">{activeDataset?.name || '—'}</div>
                  </div>
                </div>
              </div>

              {runResult && (
                <div className="p-4 sm:p-6 lg:p-8 space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                      Execution Result
                    </div>
                    <div className="text-xs font-mono text-neutral-400 tabular-nums">
                      {runResult.execution_time_ms} ms
                    </div>
                  </div>

                  {Object.keys(runResult.metrics || {}).length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 border border-neutral-800 divide-x divide-y sm:divide-y-0 divide-neutral-800 font-mono text-xs tabular-nums">
                      {Object.entries(runResult.metrics).map(([k, v]) => (
                        <div key={k} className="p-4">
                          <div className="text-[10px] uppercase text-neutral-500">{k}</div>
                          <div className="text-lg text-white mt-1">{String(v)}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {runResult.embedding && (
                    <div className="border border-neutral-800">
                      <PlotlyChart
                        height={280}
                        data={(() => {
                          const labels = runResult.embedding.labels || []
                          const groups = [...new Set(labels)]
                          if (groups.length === 0) {
                            return [
                              {
                                type: 'scatter',
                                mode: 'markers',
                                x: runResult.embedding.x,
                                y: runResult.embedding.y,
                                marker: { color: '#ffffff', size: 6 },
                              },
                            ]
                          }
                          return groups.slice(0, 10).map((g, idx) => {
                            const pts = labels.reduce((acc, lv, i) => {
                              if (lv === g) acc.push(i)
                              return acc
                            }, [])
                            return {
                              type: 'scatter',
                              mode: 'markers',
                              name: `Class ${g}`,
                              x: pts.map((i) => runResult.embedding.x[i]),
                              y: pts.map((i) => runResult.embedding.y[i]),
                              marker: {
                                color: MONO_PALETTE[idx % MONO_PALETTE.length],
                                symbol: MONO_SYMBOLS[idx % MONO_SYMBOLS.length],
                                size: 7,
                                line: { color: 'rgba(0,0,0,0.35)', width: 0.6 },
                              },
                            }
                          })
                        })()}
                        layout={{
                          title: { text: '2D PROJECTION EMBEDDING', font: { color: '#fff', size: 11 } },
                          xaxis: { title: { text: 'Component 1' } },
                          yaxis: { title: { text: 'Component 2' } },
                        }}
                      />
                    </div>
                  )}

                  {runResult.points_2d && runResult.labels && (
                    <div className="border border-neutral-800">
                      <PlotlyChart
                        height={280}
                        data={[...new Set(runResult.labels)].map((cl, idx) => {
                          const idxs = runResult.labels.reduce((a, v, i) => (v === cl ? [...a, i] : a), [])
                          return {
                            type: 'scatter',
                            mode: 'markers',
                            name: cl === -1 ? 'Noise' : `Cluster ${cl}`,
                            x: idxs.map((i) => runResult.points_2d.x[i]),
                            y: idxs.map((i) => runResult.points_2d.y[i]),
                            marker: {
                              color: cl === -1 ? '#737373' : MONO_PALETTE[idx % MONO_PALETTE.length],
                              symbol: cl === -1 ? 'x-thin' : MONO_SYMBOLS[idx % MONO_SYMBOLS.length],
                              size: 7,
                            },
                          }
                        })}
                        layout={{
                          title: { text: 'CLUSTER ASSIGNMENTS (FEATURE 1 VS 2)', font: { color: '#fff', size: 11 } },
                          xaxis: { title: { text: 'x₁ (scaled)' } },
                          yaxis: { title: { text: 'x₂ (scaled)' } },
                        }}
                      />
                    </div>
                  )}

                  {runResult.predictions && (
                    <div className="border border-neutral-800">
                      <PlotlyChart
                        height={260}
                        data={[
                          {
                            type: 'scatter',
                            mode: 'markers',
                            name: 'Predicted vs True',
                            x: runResult.predictions.y_true,
                            y: runResult.predictions.y_pred,
                            marker: { color: '#3b82f6', size: 7, opacity: 0.85 },
                          },
                          {
                            type: 'scatter',
                            mode: 'lines',
                            name: 'Ideal y = ŷ',
                            x: [
                              Math.min(...runResult.predictions.y_true),
                              Math.max(...runResult.predictions.y_true),
                            ],
                            y: [
                              Math.min(...runResult.predictions.y_true),
                              Math.max(...runResult.predictions.y_true),
                            ],
                            line: { color: '#f59e0b', dash: 'dash', width: 1.5 },
                          },
                        ]}
                        layout={{
                          title: { text: 'PREDICTED VS ACTUAL', font: { color: '#fff', size: 11 } },
                          xaxis: { title: { text: 'Actual y' } },
                          yaxis: { title: { text: 'Predicted ŷ' } },
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
