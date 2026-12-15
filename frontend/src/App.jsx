import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Sidebar.jsx'
import PageHeader from './components/PageHeader.jsx'
import Dashboard from './pages/Dashboard.jsx'
import DatasetExplorer from './pages/DatasetExplorer.jsx'
import PreprocessingStudio from './pages/PreprocessingStudio.jsx'
import AlgorithmExplorer from './pages/AlgorithmExplorer.jsx'
import { api } from './services/api.js'

function ComingNext({ index, title, description }) {
  return (
    <div className="flex flex-col min-h-screen">
      <PageHeader index={index} title={title} subtitle={description} />
      <div className="p-8 font-mono text-xs text-neutral-500">
        Module scheduled in upcoming build milestone.
      </div>
    </div>
  )
}

export default function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [health, setHealth] = useState(null)
  const [activeDataset, setActiveDataset] = useState(null)
  const [datasetCount, setDatasetCount] = useState(0)
  const [playgroundAlgo, setPlaygroundAlgo] = useState('linear_regression')

  const checkHealth = async () => {
    try {
      const h = await api.health()
      setHealth(h)
    } catch {
      setHealth({ status: 'offline' })
    }
  }

  useEffect(() => {
    checkHealth()
    const timer = setInterval(checkHealth, 15000)

    Promise.all([api.getActiveDataset(20), api.listDatasets()])
      .then(([ds, list]) => {
        setActiveDataset(ds)
        setDatasetCount(list.datasets?.length || 0)
      })
      .catch(() => {})

    return () => clearInterval(timer)
  }, [])

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <Dashboard
            health={health}
            activeDataset={activeDataset}
            datasetCount={datasetCount}
            onNavigate={setActivePage}
          />
        )
      case 'datasets':
        return (
          <DatasetExplorer
            activeDataset={activeDataset}
            onDatasetChange={setActiveDataset}
          />
        )
      case 'preprocessing':
        return (
          <PreprocessingStudio
            activeDataset={activeDataset}
            onDatasetChange={setActiveDataset}
          />
        )
      case 'algorithms':
        return (
          <AlgorithmExplorer
            activeDataset={activeDataset}
            onOpenPlayground={(playgroundId) => {
              setPlaygroundAlgo(playgroundId || 'linear_regression')
              setActivePage('playground')
            }}
          />
        )
      case 'playground':
        return (
          <ComingNext
            index="05"
            title="Interactive Playground"
            description="Step-by-step custom trace engines with live KaTeX mathematics."
          />
        )
      case 'race':
        return (
          <ComingNext
            index="06"
            title="Algorithm Race"
            description="Multi-model benchmark, evaluation metrics, and SQLite experiment history."
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        health={health}
        activeDatasetName={activeDataset?.name}
      />
      <main className="flex-1 min-w-0 bg-black">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
