import React, { useEffect, useState, useRef } from 'react'
import { Upload, RefreshCw, Check } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import StatCell from '../components/StatCell.jsx'
import DataTable from '../components/DataTable.jsx'
import DistributionChart from '../visualizations/DistributionChart.jsx'
import { api } from '../services/api.js'

const SYNTHETIC_KINDS = [
  { id: 'moons', label: 'Moons' },
  { id: 'circles', label: 'Circles' },
  { id: 'blobs', label: 'Blobs' },
  { id: 'linear_synthetic', label: 'Linear' },
]

export default function DatasetExplorer({ activeDataset, onDatasetChange }) {
  const [catalog, setCatalog] = useState([])
  const [selectedColumn, setSelectedColumn] = useState('')
  const [distribution, setDistribution] = useState(null)
  const [bins, setBins] = useState(20)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [synthKind, setSynthKind] = useState('moons')
  const [synthSamples, setSynthSamples] = useState(300)
  const [synthNoise, setSynthNoise] = useState(0.15)
  const [synthCenters, setSynthCenters] = useState(3)
  const fileInputRef = useRef(null)

  const refreshCatalog = async () => {
    try {
      const res = await api.listDatasets()
      setCatalog(res.datasets || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    refreshCatalog()
  }, [activeDataset?.id])

  useEffect(() => {
    if (activeDataset?.columns?.length) {
      const exists = activeDataset.columns.some((c) => c.name === selectedColumn)
      if (!exists) {
        setSelectedColumn(activeDataset.columns[0].name)
      }
    }
  }, [activeDataset])

  useEffect(() => {
    if (!activeDataset?.id || !selectedColumn) return
    let cancelled = false
    api
      .getDistribution(activeDataset.id, selectedColumn, bins)
      .then((res) => {
        if (!cancelled) setDistribution(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [activeDataset?.id, selectedColumn, bins])

  const handleActivate = async (id) => {
    setLoading(true)
    setError('')
    try {
      const ds = await api.activateDataset(id)
      onDatasetChange(ds)
      setSelectedColumn(ds.columns?.[0]?.name || '')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateSynthetic = async () => {
    setLoading(true)
    setError('')
    try {
      const ds = await api.createSynthetic({
        kind: synthKind,
        n_samples: Number(synthSamples),
        noise: Number(synthNoise),
        centers: Number(synthCenters),
      })
      onDatasetChange(ds)
      setSelectedColumn(ds.columns?.[0]?.name || '')
      refreshCatalog()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const ds = await api.uploadCsv(file)
      onDatasetChange(ds)
      setSelectedColumn(ds.columns?.[0]?.name || '')
      refreshCatalog()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        index="02"
        title="Dataset Explorer"
        subtitle="Browse built-in benchmark datasets, generate synthetic distributions, upload CSV files, and inspect column profiles."
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black text-xs font-mono uppercase tracking-wider hover:bg-neutral-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload CSV
            </button>
          </>
        }
      />

      {error && (
        <div className="px-4 sm:px-8 py-3 border-b border-neutral-800 bg-neutral-950 font-mono text-xs text-white break-words">
          ERROR · {error}
        </div>
      )}

      {/* Top stats strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-y lg:divide-y-0 divide-neutral-800 border-b border-neutral-800">
        <StatCell
          label="Rows"
          value={activeDataset?.shape?.rows ?? '—'}
          sub={activeDataset?.source?.toUpperCase()}
        />
        <StatCell
          label="Columns"
          value={activeDataset?.shape?.columns ?? '—'}
          sub={`Target: ${activeDataset?.target_column || 'none'}`}
        />
        <StatCell
          label="Numerical"
          value={activeDataset?.numerical_columns?.length ?? 0}
        />
        <StatCell
          label="Categorical"
          value={activeDataset?.categorical_columns?.length ?? 0}
        />
        <StatCell
          label="Missing Cells"
          value={activeDataset?.missing_cells ?? 0}
          sub={`Duplicates: ${activeDataset?.duplicate_rows ?? 0}`}
        />
      </section>

      {/* Main layout: Catalog + Synthetic Generator | Explorer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-neutral-800 border-b border-neutral-800">
        {/* Left: Catalog + Generator */}
        <div className="xl:col-span-4 divide-y divide-neutral-800">
          <div className="p-4 sm:p-5">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 mb-3">
              Dataset Catalog ({catalog.length})
            </div>
            <div className="divide-y divide-neutral-800 border border-neutral-800 max-h-[300px] xl:max-h-[380px] overflow-auto">
              {catalog.map((ds) => {
                const isActive = ds.id === activeDataset?.id
                return (
                  <button
                    key={ds.id}
                    onClick={() => handleActivate(ds.id)}
                    disabled={loading}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white text-black'
                        : 'bg-black text-neutral-200 hover:bg-neutral-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium flex items-center gap-2">
                        {isActive && <Check className="w-3 h-3" />}
                        {ds.name}
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase px-1.5 py-0.5 border ${
                          isActive
                            ? 'border-black text-black'
                            : 'border-neutral-800 text-neutral-500'
                        }`}
                      >
                        {ds.task_hint}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-snug ${
                        isActive ? 'text-neutral-700' : 'text-neutral-500'
                      }`}
                    >
                      {ds.description}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Synthetic Generator */}
          <div className="p-4 sm:p-5 space-y-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              Synthetic Generator
            </div>
            <div className="grid grid-cols-4 border border-neutral-800 divide-x divide-neutral-800">
              {SYNTHETIC_KINDS.map((k) => (
                <button
                  key={k.id}
                  onClick={() => setSynthKind(k.id)}
                  className={`py-2.5 sm:py-2 text-[10px] sm:text-[11px] font-mono uppercase cursor-pointer transition-colors ${
                    synthKind === k.id
                      ? 'bg-white text-black font-medium'
                      : 'bg-black text-neutral-400 hover:text-white'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div>
                <div className="flex justify-between text-neutral-400 mb-1.5">
                  <span>Samples (n)</span>
                  <span className="text-white tabular-nums">{synthSamples}</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={1000}
                  step={20}
                  value={synthSamples}
                  onChange={(e) => setSynthSamples(e.target.value)}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-neutral-400 mb-1.5">
                  <span>Noise (σ)</span>
                  <span className="text-white tabular-nums">{Number(synthNoise).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.6}
                  step={0.02}
                  value={synthNoise}
                  onChange={(e) => setSynthNoise(e.target.value)}
                  className="w-full"
                />
              </div>

              {synthKind === 'blobs' && (
                <div>
                  <div className="flex justify-between text-neutral-400 mb-1.5">
                    <span>Centers (k)</span>
                    <span className="text-white tabular-nums">{synthCenters}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={6}
                    step={1}
                    value={synthCenters}
                    onChange={(e) => setSynthCenters(e.target.value)}
                    className="w-full"
                  />
                </div>
              )}
            </div>

            <button
              onClick={handleGenerateSynthetic}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 border border-white text-white hover:bg-white hover:text-black text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Generate & Activate
            </button>
          </div>
        </div>

        {/* Right: Distribution & Column Schema */}
        <div className="xl:col-span-8 divide-y divide-neutral-800">
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                  Feature Distribution
                </div>
                <div className="text-sm text-white font-medium mt-0.5">
                  {activeDataset?.name}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={selectedColumn}
                  onChange={(e) => setSelectedColumn(e.target.value)}
                  className="flex-1 sm:flex-none min-w-[160px] bg-black border border-neutral-800 text-white text-xs font-mono px-3 py-2 sm:py-1.5 focus:outline-none focus:border-white"
                >
                  {(activeDataset?.columns || []).map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.kind})
                    </option>
                  ))}
                </select>

                {distribution?.kind === 'numerical' && (
                  <div className="flex items-center gap-2 font-mono text-xs text-neutral-400">
                    <span>Bins</span>
                    <input
                      type="range"
                      min={5}
                      max={40}
                      value={bins}
                      onChange={(e) => setBins(Number(e.target.value))}
                      className="w-20"
                    />
                    <span className="text-white tabular-nums w-5 text-right">{bins}</span>
                  </div>
                )}
              </div>
            </div>

            <DistributionChart distribution={distribution} height={270} />
          </div>

          <div className="p-4 sm:p-6 space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              Column Schema & Summary Statistics
            </div>
            <div className="overflow-auto overscroll-x-contain border border-neutral-800 max-h-72">
              <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
                <thead className="sticky top-0 bg-black border-b border-neutral-800">
                  <tr>
                    {['Column', 'Type', 'Missing', 'Unique', 'Mean', 'Std'].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2 text-[10px] uppercase tracking-wider text-neutral-500 border-r border-neutral-800 last:border-r-0 font-normal"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800">
                  {(activeDataset?.columns || []).map((col) => (
                    <tr
                      key={col.name}
                      onClick={() => setSelectedColumn(col.name)}
                      className={`cursor-pointer transition-colors ${
                        selectedColumn === col.name
                          ? 'bg-white text-black'
                          : 'hover:bg-neutral-950 text-neutral-200'
                      }`}
                    >
                      <td className="px-3 py-2 border-r border-neutral-800 font-medium whitespace-nowrap">
                        {col.name}
                      </td>
                      <td
                        className={`px-3 py-2 border-r border-neutral-800 uppercase text-[10px] ${
                          selectedColumn === col.name ? 'text-neutral-700' : 'text-neutral-500'
                        }`}
                      >
                        {col.kind}
                      </td>
                      <td className="px-3 py-2 border-r border-neutral-800">{col.missing}</td>
                      <td className="px-3 py-2 border-r border-neutral-800">{col.unique}</td>
                      <td className="px-3 py-2 border-r border-neutral-800">
                        {col.mean ?? '—'}
                      </td>
                      <td className="px-3 py-2">{col.std ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 20-Row Preview */}
      <section className="p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
            Data Preview (First 20 Rows)
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            Showing {activeDataset?.preview?.length || 0} of {activeDataset?.shape?.rows || 0} rows
          </div>
        </div>
        <DataTable
          columns={activeDataset?.columns?.map((c) => c.name)}
          rows={activeDataset?.preview || []}
          maxHeight="max-h-96"
        />
      </section>
    </div>
  )
}
