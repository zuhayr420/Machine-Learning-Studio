import React, { useEffect, useState } from 'react'
import { Play, Save, RotateCcw } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import StatCell from '../components/StatCell.jsx'
import DataTable from '../components/DataTable.jsx'
import { api } from '../services/api.js'

const DEFAULT_CONFIG = {
  remove_duplicates: false,
  missing_strategy: 'none',
  outlier_method: 'none',
  outlier_threshold: 1.5,
  remove_outliers: true,
  encoding: 'none',
  scaler: 'none',
  test_size: 0.2,
}

export default function PreprocessingStudio({ activeDataset, onDatasetChange }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [targetCol, setTargetCol] = useState('')
  const [selectedFeatures, setSelectedFeatures] = useState([])
  const [result, setResult] = useState(null)
  const [viewTab, setViewTab] = useState('after')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeDataset) return
    const allCols = (activeDataset.columns || []).map((c) => c.name)
    const t = activeDataset.target_column || allCols[allCols.length - 1] || ''
    setTargetCol(t)
    setSelectedFeatures(allCols.filter((c) => c !== t))
    setResult(null)
    setError('')
  }, [activeDataset?.id])

  const toggleFeature = (col) => {
    setSelectedFeatures((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    )
  }

  const runPipeline = async (commitAsActive = false) => {
    if (!activeDataset) return
    setLoading(true)
    setError('')
    try {
      const payload = {
        dataset_id: activeDataset.id,
        target_column: targetCol || null,
        feature_columns: selectedFeatures.length > 0 ? selectedFeatures : null,
        ...config,
        outlier_threshold: Number(config.outlier_threshold),
        test_size: Number(config.test_size),
        commit_as_active: commitAsActive,
      }
      const res = await api.applyPreprocessing(payload)
      setResult(res)
      setViewTab('after')
      if (commitAsActive && res.dataset_id) {
        const updated = await api.getDataset(res.dataset_id, 20)
        onDatasetChange(updated)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const allCols = (activeDataset?.columns || []).map((c) => c.name)

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        index="03"
        title="Preprocessing Studio"
        subtitle="Configure cleaning, encoding, scaling, outlier handling, and train/test splitting with live before/after dataset diffs."
        actions={
          <>
            <button
              onClick={() => {
                setConfig(DEFAULT_CONFIG)
                setResult(null)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white text-xs font-mono uppercase cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              onClick={() => runPipeline(false)}
              disabled={loading || !activeDataset}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-white text-white hover:bg-white hover:text-black text-xs font-mono uppercase cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              Preview Diff
            </button>
            <button
              onClick={() => runPipeline(true)}
              disabled={loading || !activeDataset}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-black hover:bg-neutral-200 text-xs font-mono uppercase cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              Commit Dataset
            </button>
          </>
        }
      />

      {error && (
        <div className="px-4 sm:px-8 py-3 border-b border-neutral-800 bg-neutral-950 font-mono text-xs text-white break-words">
          ERROR · {error}
        </div>
      )}

      {/* Diff summary strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-y lg:divide-y-0 divide-neutral-800 border-b border-neutral-800">
        <StatCell
          label="Rows Delta"
          value={
            result
              ? `${result.before.shape.rows} → ${result.after.shape.rows}`
              : activeDataset?.shape?.rows ?? '—'
          }
          sub={result ? `Δ ${result.diff.rows_delta >= 0 ? '+' : ''}${result.diff.rows_delta}` : 'Pending run'}
        />
        <StatCell
          label="Columns Delta"
          value={
            result
              ? `${result.before.shape.columns} → ${result.after.shape.columns}`
              : activeDataset?.shape?.columns ?? '—'
          }
          sub={result ? `Δ ${result.diff.cols_delta >= 0 ? '+' : ''}${result.diff.cols_delta}` : 'Pending run'}
        />
        <StatCell
          label="Missing Delta"
          value={
            result
              ? `${result.before.missing_cells} → ${result.after.missing_cells}`
              : activeDataset?.missing_cells ?? 0
          }
          sub={result ? `Δ ${result.diff.missing_delta}` : 'Pending run'}
        />
        <StatCell
          label="Outliers Flagged"
          value={result ? result.diff.outliers_detected : '—'}
          sub={config.outlier_method.toUpperCase()}
        />
        <StatCell
          label="Train / Test Split"
          value={
            result?.split
              ? `${result.split.train_rows} / ${result.split.test_rows}`
              : `${Math.round((1 - config.test_size) * 100)}% / ${Math.round(config.test_size * 100)}%`
          }
          sub={`Test ratio: ${config.test_size.toFixed(2)}`}
        />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-neutral-800 flex-1">
        {/* Controls Column */}
        <div className="xl:col-span-4 divide-y divide-neutral-800">
          {/* Missing values */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              01 · Missing Value Handling
            </div>
            <div className="grid grid-cols-5 border border-neutral-800 divide-x divide-neutral-800">
              {['none', 'drop', 'mean', 'median', 'mode'].map((m) => (
                <button
                  key={m}
                  onClick={() => setConfig((c) => ({ ...c, missing_strategy: m }))}
                  className={`py-2.5 sm:py-2 text-[9px] sm:text-[10px] font-mono uppercase cursor-pointer ${
                    config.missing_strategy === m
                      ? 'bg-white text-black font-medium'
                      : 'bg-black text-neutral-400 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <label className="flex items-center justify-between pt-1 cursor-pointer font-mono text-xs text-neutral-300">
              <span>Remove duplicate rows</span>
              <input
                type="checkbox"
                checked={config.remove_duplicates}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, remove_duplicates: e.target.checked }))
                }
                className="accent-white w-3.5 h-3.5"
              />
            </label>
          </div>

          {/* Encoding & Scaling */}
          <div className="p-4 sm:p-5 space-y-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              02 · Encoding & Feature Scaling
            </div>
            <div>
              <div className="text-[11px] font-mono text-neutral-400 mb-1.5">
                Categorical Encoding
              </div>
              <div className="grid grid-cols-3 border border-neutral-800 divide-x divide-neutral-800">
                {[
                  ['none', 'None'],
                  ['label', 'Label'],
                  ['onehot', 'One-Hot'],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => setConfig((c) => ({ ...c, encoding: val }))}
                    className={`py-2 text-[10px] font-mono uppercase cursor-pointer ${
                      config.encoding === val
                        ? 'bg-white text-black font-medium'
                        : 'bg-black text-neutral-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-mono text-neutral-400 mb-1.5">
                Numerical Scaling
              </div>
              <div className="grid grid-cols-3 border border-neutral-800 divide-x divide-neutral-800">
                {[
                  ['none', 'None'],
                  ['standard', 'Standard'],
                  ['minmax', 'MinMax'],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => setConfig((c) => ({ ...c, scaler: val }))}
                    className={`py-2 text-[10px] font-mono uppercase cursor-pointer ${
                      config.scaler === val
                        ? 'bg-white text-black font-medium'
                        : 'bg-black text-neutral-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Outliers */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              03 · Outlier Detection
            </div>
            <div className="grid grid-cols-3 border border-neutral-800 divide-x divide-neutral-800">
              {[
                ['none', 'None'],
                ['iqr', 'IQR'],
                ['zscore', 'Z-Score'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      outlier_method: val,
                      outlier_threshold: val === 'zscore' ? 3.0 : 1.5,
                    }))
                  }
                  className={`py-2 text-[10px] font-mono uppercase cursor-pointer ${
                    config.outlier_method === val
                      ? 'bg-white text-black font-medium'
                      : 'bg-black text-neutral-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {config.outlier_method !== 'none' && (
              <div className="space-y-2.5 pt-1 font-mono text-xs">
                <div className="flex justify-between text-neutral-400">
                  <span>Threshold</span>
                  <span className="text-white tabular-nums">
                    {Number(config.outlier_threshold).toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={config.outlier_method === 'iqr' ? 1.0 : 1.5}
                  max={config.outlier_method === 'iqr' ? 3.5 : 5.0}
                  step={0.1}
                  value={config.outlier_threshold}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, outlier_threshold: Number(e.target.value) }))
                  }
                  className="w-full"
                />
                <label className="flex items-center justify-between cursor-pointer text-neutral-300">
                  <span>Remove detected outliers</span>
                  <input
                    type="checkbox"
                    checked={config.remove_outliers}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, remove_outliers: e.target.checked }))
                    }
                    className="accent-white w-3.5 h-3.5"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Target & Feature Selection + Split */}
          <div className="p-4 sm:p-5 space-y-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              04 · Columns & Train-Test Split
            </div>
            <div>
              <label className="block text-[11px] font-mono text-neutral-400 mb-1.5">
                Target Column
              </label>
              <select
                value={targetCol}
                onChange={(e) => {
                  const newTarget = e.target.value
                  setTargetCol(newTarget)
                  setSelectedFeatures((prev) => prev.filter((c) => c !== newTarget))
                }}
                className="w-full bg-black border border-neutral-800 text-white text-xs font-mono px-3 py-2 focus:outline-none focus:border-white"
              >
                {allCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-neutral-400 mb-1.5">
                <span>Features ({selectedFeatures.length})</span>
                <button
                  onClick={() => setSelectedFeatures(allCols.filter((c) => c !== targetCol))}
                  className="underline hover:text-white cursor-pointer"
                >
                  All
                </button>
              </div>
              <div className="border border-neutral-800 max-h-40 overflow-auto divide-y divide-neutral-800">
                {allCols
                  .filter((c) => c !== targetCol)
                  .map((col) => {
                    const checked = selectedFeatures.includes(col)
                    return (
                      <label
                        key={col}
                        className="flex items-center justify-between px-3 py-2.5 sm:py-1.5 font-mono text-xs cursor-pointer hover:bg-neutral-950"
                      >
                        <span className={checked ? 'text-white' : 'text-neutral-500'}>
                          {col}
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFeature(col)}
                          className="accent-white w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0"
                        />
                      </label>
                    )
                  })}
              </div>
            </div>

            <div className="font-mono text-xs">
              <div className="flex justify-between text-neutral-400 mb-1.5">
                <span>Test Split Ratio</span>
                <span className="text-white tabular-nums">
                  {Math.round(config.test_size * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.5}
                step={0.05}
                value={config.test_size}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, test_size: Number(e.target.value) }))
                }
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* Right: Execution Log & Before/After Preview */}
        <div className="xl:col-span-8 divide-y divide-neutral-800">
          {result?.steps_applied?.length > 0 && (
            <div className="p-4 sm:p-6 space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                Pipeline Execution Log {result.committed ? '· COMMITTED AS ACTIVE' : '· PREVIEW ONLY'}
              </div>
              <ul className="border border-neutral-800 divide-y divide-neutral-800 font-mono text-xs">
                {result.steps_applied.map((step, i) => (
                  <li key={i} className="px-4 py-2 text-neutral-200">
                    <span className="text-neutral-600 mr-3">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                Dataset Preview Diff
              </div>
              <div className="flex border border-neutral-800 divide-x divide-neutral-800">
                {['before', 'after'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setViewTab(tab)}
                    disabled={tab === 'after' && !result}
                    className={`px-4 py-1.5 text-[10px] font-mono uppercase cursor-pointer disabled:opacity-40 ${
                      viewTab === tab
                        ? 'bg-white text-black font-medium'
                        : 'bg-black text-neutral-400 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {result ? (
              <DataTable
                columns={
                  viewTab === 'before'
                    ? result.before.columns.map((c) => c.name)
                    : result.after.columns.map((c) => c.name)
                }
                rows={viewTab === 'before' ? result.before.preview : result.after.preview}
                maxHeight="max-h-[420px]"
              />
            ) : (
              <div className="space-y-3">
                <div className="text-xs font-mono text-neutral-500">
                  Configure steps on the left and click <span className="text-white">Preview Diff</span> to inspect the transformation.
                </div>
                <DataTable
                  columns={allCols}
                  rows={activeDataset?.preview || []}
                  maxHeight="max-h-[380px]"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
