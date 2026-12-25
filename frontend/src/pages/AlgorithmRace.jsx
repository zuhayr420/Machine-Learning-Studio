import React, { useEffect, useState } from 'react'
import { Flag, Trophy } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import PlotlyChart, {
  MONO_PALETTE,
  MONO_SYMBOLS,
} from '../visualizations/PlotlyChart.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { api } from '../services/api.js'

const TASK_DEFAULTS = {
  classification: ['logistic_regression', 'knn_clf', 'decision_tree_clf', 'random_forest_clf', 'svm', 'naive_bayes'],
  regression: ['linear_regression', 'ridge_regression', 'lasso_regression', 'random_forest_reg', 'gradient_boosting_reg'],
  clustering: ['kmeans', 'hierarchical', 'dbscan', 'gmm'],
}

export default function AlgorithmRace({ activeDataset }) {
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const [task, setTask] = useState('classification')
  const [allAlgos, setAllAlgos] = useState([])
  const [selectedIds, setSelectedIds] = useState(TASK_DEFAULTS.classification)
  const [testSize, setTestSize] = useState(0.2)
  const [raceResult, setRaceResult] = useState(null)
  const [focusedResult, setFocusedResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .listAlgorithms('all')
      .then((res) => setAllAlgos(res.algorithms || []))
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    if (!activeDataset) return
    if (['classification', 'regression', 'clustering'].includes(activeDataset.task_hint)) {
      setTask(activeDataset.task_hint)
      setSelectedIds(TASK_DEFAULTS[activeDataset.task_hint])
      setRaceResult(null)
      setFocusedResult(null)
    }
  }, [activeDataset?.id])

  const candidates = allAlgos.filter((a) => {
    if (task === 'classification') return ['classification', 'ensemble'].includes(a.category)
    return a.category === task
  })

  const toggleAlgo = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleRunRace = async () => {
    if (!activeDataset || selectedIds.length === 0) return
    setLoading(true)
    setError('')
    try {
      const res = await api.runRace({
        dataset_id: activeDataset.id,
        algorithm_ids: selectedIds,
        test_size: testSize,
      })
      setRaceResult(res)
      setFocusedResult(res.results?.[0] || null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const metricColumns =
    task === 'regression'
      ? ['r2', 'adjusted_r2', 'mae', 'mse', 'rmse']
      : task === 'clustering'
      ? ['silhouette', 'davies_bouldin', 'calinski_harabasz', 'inertia', 'n_clusters']
      : ['accuracy', 'precision', 'recall', 'f1', 'roc_auc']

  const primaryMetricKey =
    task === 'regression' ? 'r2' : task === 'clustering' ? 'silhouette' : 'accuracy'

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        index="06"
        title="Algorithm Race & Evaluation"
        subtitle={`Benchmark multiple models head-to-head on ${activeDataset?.name || 'active dataset'}, inspect Confusion Matrices, ROC curves, and residual plots, and persist winners to SQLite.`}
        actions={
          <button
            onClick={handleRunRace}
            disabled={loading || selectedIds.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 sm:py-2 bg-white text-black hover:bg-neutral-200 text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Flag className="w-3.5 h-3.5" />
            {loading ? 'Racing...' : `Launch Race (${selectedIds.length})`}
          </button>
        }
      />

      {/* Task tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center border-b border-neutral-800 bg-black">
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar divide-x divide-neutral-800 border-b sm:border-b-0 sm:border-r border-neutral-800">
          {['classification', 'regression', 'clustering'].map((t) => (
            <button
              key={t}
              onClick={() => {
                setTask(t)
                setSelectedIds(TASK_DEFAULTS[t])
                setRaceResult(null)
                setFocusedResult(null)
              }}
              className={`px-4 sm:px-5 py-2.5 text-[11px] font-mono uppercase cursor-pointer shrink-0 whitespace-nowrap flex-1 sm:flex-none ${
                task === t
                  ? 'bg-white text-black font-medium'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="sm:ml-auto flex items-center gap-3 px-4 sm:px-5 py-2.5 sm:py-0 font-mono text-xs text-neutral-400">
          <span className="shrink-0">Test Split</span>
          <input
            type="range"
            min={0.1}
            max={0.4}
            step={0.05}
            value={testSize}
            onChange={(e) => setTestSize(Number(e.target.value))}
            className="flex-1 sm:w-24"
          />
          <span className="text-white tabular-nums shrink-0">{Math.round(testSize * 100)}%</span>
        </div>
      </div>

      {error && (
        <div className="px-4 sm:px-8 py-3 border-b border-neutral-800 bg-neutral-950 font-mono text-xs text-white break-words">
          ERROR · {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-neutral-800 flex-1">
        {/* Left: Model Selector */}
        <div className="xl:col-span-3 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-neutral-500">
            <span>Contenders ({selectedIds.length})</span>
            <button
              onClick={() => setSelectedIds(candidates.map((c) => c.id))}
              className="underline hover:text-white cursor-pointer"
            >
              All
            </button>
          </div>
          <div className="border border-neutral-800 divide-y divide-neutral-800 max-h-[260px] xl:max-h-[540px] overflow-auto">
            {candidates.map((algo) => {
              const checked = selectedIds.includes(algo.id)
              return (
                <label
                  key={algo.id}
                  className={`flex items-center justify-between px-3.5 py-2.5 font-mono text-xs cursor-pointer transition-colors ${
                    checked ? 'bg-neutral-950 text-white' : 'text-neutral-400 hover:bg-neutral-950'
                  }`}
                >
                  <span className="truncate pr-2">{algo.name}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAlgo(algo.id)}
                    className="accent-white w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0"
                  />
                </label>
              )
            })}
          </div>
        </div>

        {/* Right: Results & Diagnostics */}
        <div className="xl:col-span-9 divide-y divide-neutral-800 min-w-0">
          {!raceResult ? (
            <div className="p-8 sm:p-16 text-center font-mono text-xs text-neutral-500">
              Select algorithms and click <span className="text-white">Launch Race</span> to execute a side-by-side benchmark.
            </div>
          ) : (
            <>
              {/* Leaderboard Table */}
              <div className="p-4 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                    Side-by-Side Comparison · Tap a row to inspect diagnostics
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase text-white">
                    <Trophy className="w-3 h-3" />
                    Winner Saved to SQLite
                  </div>
                </div>
                <div className="overflow-auto overscroll-x-contain border border-neutral-800">
                  <table className="w-full text-left border-collapse font-mono text-[11px] sm:text-xs tabular-nums">
                    <thead className="border-b border-neutral-800 bg-black">
                      <tr>
                        <th className="px-3 py-2 text-[10px] uppercase text-neutral-500 border-r border-neutral-800 font-normal">
                          Rank
                        </th>
                        <th className="px-3 py-2 text-[10px] uppercase text-neutral-500 border-r border-neutral-800 font-normal">
                          Model
                        </th>
                        {metricColumns.map((m) => (
                          <th
                            key={m}
                            className="px-3 py-2 text-[10px] uppercase text-neutral-500 border-r border-neutral-800 font-normal"
                          >
                            {m}
                          </th>
                        ))}
                        <th className="px-3 py-2 text-[10px] uppercase text-neutral-500 font-normal">
                          Time (ms)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                      {raceResult.results.map((r, idx) => {
                        const isFocused = focusedResult?.algorithm_id === r.algorithm_id
                        const isWinner = r.algorithm_id === raceResult.winner_id
                        return (
                          <tr
                            key={r.algorithm_id}
                            onClick={() => setFocusedResult(r)}
                            className={`cursor-pointer transition-colors ${
                              isFocused
                                ? 'bg-white text-black'
                                : 'hover:bg-neutral-950 text-neutral-200'
                            }`}
                          >
                            <td className="px-3 py-2 border-r border-neutral-800">
                              #{idx + 1} {isWinner ? '★' : ''}
                            </td>
                            <td className="px-3 py-2 border-r border-neutral-800 font-medium whitespace-nowrap">
                              {r.name}
                            </td>
                            {metricColumns.map((m) => (
                              <td key={m} className="px-3 py-2 border-r border-neutral-800">
                                {r.metrics?.[m] ?? '—'}
                              </td>
                            ))}
                            <td className="px-3 py-2">{r.execution_time_ms}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Comparison Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-800">
                <div className="p-3">
                  <PlotlyChart
                    height={250}
                    data={[
                      {
                        type: 'bar',
                        x: raceResult.results.map((r) => r.name.replace(/ Classifier| Regressor/g, '')),
                        y: raceResult.results.map((r) => r.metrics?.[primaryMetricKey] ?? 0),
                        marker: {
                          color: raceResult.results.map((r) =>
                            r.algorithm_id === raceResult.winner_id ? '#3b82f6' : isLight ? '#cbd5e1' : '#3f3f46'
                          ),
                        },
                      },
                    ]}
                    layout={{
                      title: {
                        text: `PRIMARY METRIC (${primaryMetricKey.toUpperCase()})`,
                        font: { color: '#fff', size: 11 },
                      },
                      margin: { l: 48, r: 16, t: 36, b: 68 },
                      xaxis: { tickangle: -25 },
                      yaxis: { title: { text: primaryMetricKey } },
                    }}
                  />
                </div>
                <div className="p-3">
                  <PlotlyChart
                    height={250}
                    data={[
                      {
                        type: 'bar',
                        x: raceResult.results.map((r) => r.name.replace(/ Classifier| Regressor/g, '')),
                        y: raceResult.results.map((r) => r.execution_time_ms),
                        marker: { color: '#f59e0b' },
                      },
                    ]}
                    layout={{
                      title: { text: 'EXECUTION TIME (MS)', font: { color: '#fff', size: 11 } },
                      margin: { l: 48, r: 16, t: 36, b: 68 },
                      xaxis: { tickangle: -25 },
                      yaxis: { title: { text: 'ms' } },
                    }}
                  />
                </div>
              </div>

              {/* Focused Model Diagnostics */}
              {focusedResult && (
                <div className="p-4 sm:p-6 space-y-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                    Detailed Diagnostics · {focusedResult.name}
                  </div>

                  {focusedResult.task === 'classification' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-neutral-800 border border-neutral-800">
                      {focusedResult.confusion_matrix && (
                        <PlotlyChart
                          height={280}
                          data={[
                            {
                              type: 'heatmap',
                              z: focusedResult.confusion_matrix.matrix,
                              x: focusedResult.confusion_matrix.labels.map((l) => `Pred ${l}`),
                              y: focusedResult.confusion_matrix.labels.map((l) => `True ${l}`),
                              colorscale: isLight
                                ? [
                                    [0, '#f8fafc'],
                                    [1, '#2563eb'],
                                  ]
                                : [
                                    [0, '#0a0a0a'],
                                    [1, '#3b82f6'],
                                  ],
                              showscale: false,
                              text: focusedResult.confusion_matrix.matrix.map((row) =>
                                row.map((v) => String(v))
                              ),
                              texttemplate: '%{text}',
                              textfont: { family: 'JetBrains Mono, monospace', size: 12 },
                            },
                          ]}
                          layout={{
                            title: { text: 'CONFUSION MATRIX', font: { color: '#fff', size: 11 } },
                            yaxis: { autorange: 'reversed' },
                          }}
                        />
                      )}

                      {focusedResult.roc_curve ? (
                        <PlotlyChart
                          height={280}
                          data={[
                            {
                              type: 'scatter',
                              mode: 'lines',
                              name: `ROC (AUC=${focusedResult.roc_curve.auc})`,
                              x: focusedResult.roc_curve.fpr,
                              y: focusedResult.roc_curve.tpr,
                              line: { color: '#3b82f6', width: 2.2 },
                            },
                            {
                              type: 'scatter',
                              mode: 'lines',
                              name: 'Random',
                              x: [0, 1],
                              y: [0, 1],
                              line: { color: isLight ? '#94a3b8' : '#525252', dash: 'dash', width: 1.2 },
                            },
                          ]}
                          layout={{
                            title: { text: 'ROC CURVE', font: { color: '#fff', size: 11 } },
                            xaxis: { title: { text: 'False Positive Rate' } },
                            yaxis: { title: { text: 'True Positive Rate' } },
                          }}
                        />
                      ) : (
                        <div className="h-[280px] flex items-center justify-center font-mono text-xs text-neutral-500">
                          ROC curve unavailable for this estimator.
                        </div>
                      )}
                    </div>
                  )}

                  {focusedResult.decision_boundary && (
                    <div className="border border-neutral-800">
                      <PlotlyChart
                        height={290}
                        data={[
                          {
                            type: 'heatmap',
                            x: focusedResult.decision_boundary.grid_x,
                            y: focusedResult.decision_boundary.grid_y,
                            z: focusedResult.decision_boundary.z,
                            colorscale: isLight
                              ? [
                                  [0, '#dbeafe'],
                                  [0.5, '#fef3c7'],
                                  [1, '#d1fae5'],
                                ]
                              : [
                                  [0, '#1e3a8a'],
                                  [0.5, '#78350f'],
                                  [1, '#064e3b'],
                                ],
                            showscale: false,
                            opacity: 0.45,
                          },
                          ...[...new Set(focusedResult.decision_boundary.labels)].map((cl, idx) => {
                            const idxs = focusedResult.decision_boundary.labels.reduce(
                              (a, v, i) => (v === cl ? [...a, i] : a),
                              []
                            )
                            return {
                              type: 'scatter',
                              mode: 'markers',
                              name: `Class ${cl}`,
                              x: idxs.map((i) => focusedResult.decision_boundary.x[i]),
                              y: idxs.map((i) => focusedResult.decision_boundary.y[i]),
                              marker: {
                                color: MONO_PALETTE[idx % MONO_PALETTE.length],
                                symbol: MONO_SYMBOLS[idx % MONO_SYMBOLS.length],
                                size: 6.5,
                                line: { color: isLight ? '#ffffff' : '#000000', width: 0.6 },
                              },
                            }
                          }),
                        ]}
                        layout={{
                          title: {
                            text: `2D DECISION BOUNDARY · ${focusedResult.name.toUpperCase()}`,
                            font: { color: '#fff', size: 11 },
                          },
                          xaxis: { title: { text: 'Feature 1' } },
                          yaxis: { title: { text: 'Feature 2' } },
                        }}
                      />
                    </div>
                  )}

                  {focusedResult.task === 'regression' && focusedResult.residuals && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-neutral-800 border border-neutral-800">
                      <PlotlyChart
                        height={280}
                        data={[
                          {
                            type: 'scatter',
                            mode: 'markers',
                            name: 'Residuals',
                            x: focusedResult.residuals.y_pred,
                            y: focusedResult.residuals.residual,
                            marker: { color: '#3b82f6', size: 6.5, opacity: 0.85 },
                          },
                          {
                            type: 'scatter',
                            mode: 'lines',
                            name: 'Zero Error',
                            x: [
                              Math.min(...focusedResult.residuals.y_pred),
                              Math.max(...focusedResult.residuals.y_pred),
                            ],
                            y: [0, 0],
                            line: { color: '#ef4444', dash: 'dash', width: 1.5 },
                          },
                        ]}
                        layout={{
                          title: { text: 'RESIDUAL PLOT (y - ŷ VS ŷ)', font: { color: '#fff', size: 11 } },
                          xaxis: { title: { text: 'Predicted ŷ' } },
                          yaxis: { title: { text: 'Residual' } },
                        }}
                      />
                      <PlotlyChart
                        height={280}
                        data={[
                          {
                            type: 'scatter',
                            mode: 'markers',
                            name: 'Samples',
                            x: focusedResult.residuals.y_true,
                            y: focusedResult.residuals.y_pred,
                            marker: { color: '#f59e0b', size: 6.5, opacity: 0.85 },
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

                  {focusedResult.task === 'clustering' && focusedResult.cluster_scatter && (
                    <div className="border border-neutral-800">
                      <PlotlyChart
                        height={290}
                        data={[...new Set(focusedResult.cluster_scatter.labels)].map((cl, idx) => {
                          const idxs = focusedResult.cluster_scatter.labels.reduce(
                            (a, v, i) => (v === cl ? [...a, i] : a),
                            []
                          )
                          return {
                            type: 'scatter',
                            mode: 'markers',
                            name: cl === -1 ? 'Noise' : `Cluster ${cl}`,
                            x: idxs.map((i) => focusedResult.cluster_scatter.x[i]),
                            y: idxs.map((i) => focusedResult.cluster_scatter.y[i]),
                            marker: {
                              color: cl === -1 ? '#737373' : MONO_PALETTE[idx % MONO_PALETTE.length],
                              symbol: cl === -1 ? 'x-thin' : MONO_SYMBOLS[idx % MONO_SYMBOLS.length],
                              size: 7,
                            },
                          }
                        })}
                        layout={{
                          title: { text: 'CLUSTER SCATTER (SCALED F1 VS F2)', font: { color: '#fff', size: 11 } },
                          xaxis: { title: { text: 'x₁' } },
                          yaxis: { title: { text: 'x₂' } },
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
