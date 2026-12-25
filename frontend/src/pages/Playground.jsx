import React, { useEffect, useState, useRef } from 'react'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RefreshCw,
} from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import MathFormula from '../components/MathFormula.jsx'
import PlotlyChart, {
  MONO_PALETTE,
  MONO_SYMBOLS,
} from '../visualizations/PlotlyChart.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import NetworkGraph from '../visualizations/NetworkGraph.jsx'
import GridWorldCanvas from '../visualizations/GridWorldCanvas.jsx'
import { api } from '../services/api.js'

const PLAYGROUND_ALGOS = [
  { id: 'linear_regression', label: 'Linear Regression (GD)' },
  { id: 'kmeans', label: 'K-Means Clustering' },
  { id: 'logistic_regression', label: 'Logistic Regression' },
  { id: 'perceptron', label: 'Perceptron' },
  { id: 'decision_tree', label: 'Decision Tree' },
  { id: 'mlp', label: 'PyTorch MLP' },
  { id: 'q_learning', label: 'Q-Learning (RL)' },
  { id: 'sarsa', label: 'SARSA (RL)' },
]

function TreeNodeView({ node, activeId }) {
  if (!node) return null
  const isActive = node.id === activeId
  const isLeaf = !node.left && !node.right
  return (
    <div className="flex flex-col items-center">
      <div
        className={`border px-3 py-2 text-[10px] font-mono tabular-nums text-center min-w-[122px] ${
          isActive
            ? 'bg-white text-black border-white'
            : 'bg-black text-neutral-200 border-neutral-700'
        }`}
      >
        <div className="font-semibold">
          {isLeaf ? `LEAF · C${node.prediction}` : `${node.feature} ≤ ${node.threshold}`}
        </div>
        <div className={isActive ? 'text-neutral-700' : 'text-neutral-500'}>
          n={node.samples} · imp={node.impurity}
        </div>
        {!isLeaf && (
          <div className={isActive ? 'text-neutral-700' : 'text-neutral-400'}>
            gain={node.gain}
          </div>
        )}
      </div>
      {!isLeaf && (
        <div className="flex items-start gap-4 mt-4 pt-3 border-t border-neutral-700 relative">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono text-neutral-500 mb-1">T</span>
            <TreeNodeView node={node.left} activeId={activeId} />
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono text-neutral-500 mb-1">F</span>
            <TreeNodeView node={node.right} activeId={activeId} />
          </div>
        </div>
      )}
    </div>
  )
}

export default function Playground({ initialAlgo = 'linear_regression' }) {
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const [algoId, setAlgoId] = useState(
    PLAYGROUND_ALGOS.some((a) => a.id === initialAlgo) ? initialAlgo : 'linear_regression'
  )
  const [trace, setTrace] = useState(null)
  const [stepIdx, setStepIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState(260)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Hyperparameters
  const [lr, setLr] = useState(0.05)
  const [epochs, setEpochs] = useState(40)
  const [noise, setNoise] = useState(1.2)
  const [kClusters, setKClusters] = useState(3)
  const [criterion, setCriterion] = useState('gini')
  const [maxDepth, setMaxDepth] = useState(3)
  const [mlpDataset, setMlpDataset] = useState('moons')
  const [mlpHidden, setMlpHidden] = useState('6,4')
  const [mlpActivation, setMlpActivation] = useState('tanh')
  const [rlAlpha, setRlAlpha] = useState(0.25)
  const [rlGamma, setRlGamma] = useState(0.9)
  const [rlEpsilon, setRlEpsilon] = useState(0.25)
  const [rlEpisodes, setRlEpisodes] = useState(35)
  const [seed, setSeed] = useState(42)

  const timerRef = useRef(null)

  useEffect(() => {
    if (PLAYGROUND_ALGOS.some((a) => a.id === initialAlgo)) {
      setAlgoId(initialAlgo)
    }
  }, [initialAlgo])

  const loadTrace = async (targetAlgo = algoId) => {
    setPlaying(false)
    setLoading(true)
    setError('')
    try {
      const params =
        targetAlgo === 'linear_regression'
          ? { learning_rate: lr, epochs, noise, seed }
          : targetAlgo === 'kmeans'
          ? { k: kClusters, seed }
          : targetAlgo === 'decision_tree'
          ? { criterion, max_depth: maxDepth, seed }
          : targetAlgo === 'mlp'
          ? {
              dataset: mlpDataset,
              hidden_layers: mlpHidden,
              activation: mlpActivation,
              learning_rate: Math.max(0.02, lr * 1.6),
              epochs,
              seed,
            }
          : targetAlgo === 'q_learning' || targetAlgo === 'sarsa'
          ? { alpha: rlAlpha, gamma: rlGamma, epsilon: rlEpsilon, episodes: rlEpisodes, seed }
          : { learning_rate: Math.max(0.1, lr * 4), epochs, seed }

      const res = await api.getPlaygroundTrace(targetAlgo, params)
      setTrace(res)
      setStepIdx(0)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTrace(algoId)
  }, [algoId])

  useEffect(() => {
    if (!playing || !trace?.steps?.length) return
    timerRef.current = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= trace.steps.length - 1) {
          setPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, speedMs)
    return () => clearInterval(timerRef.current)
  }, [playing, speedMs, trace?.steps?.length])

  const step = trace?.steps?.[stepIdx] || null
  const maxStep = Math.max(0, (trace?.steps?.length || 1) - 1)

  const renderMathLab = () => {
    if (!trace || !step) return null
    if (trace.algorithm === 'linear_regression') {
      return (
        <div className="space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Hypothesis Function
            </div>
            <MathFormula
              latex={`\\hat{y} = ${step.theta_0.toFixed(4)} + (${step.theta_1.toFixed(4)})x`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3">
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Cost Function (MSE)
            </div>
            <MathFormula
              latex={`J(\\theta_0, \\theta_1) = \\frac{1}{m}\\sum_{i=1}^{m}(\\hat{y}^{(i)} - y^{(i)})^2 = ${step.mse.toFixed(4)}`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3">
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Gradient Update
            </div>
            <MathFormula
              latex={`\\frac{\\partial J}{\\partial \\theta_0} = ${step.grad_0.toFixed(4)}, \\quad \\frac{\\partial J}{\\partial \\theta_1} = ${step.grad_1.toFixed(4)}`}
              display={true}
            />
          </div>
        </div>
      )
    }
    if (trace.algorithm === 'kmeans') {
      return (
        <div className="space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Within-Cluster Sum of Squares (WCSS)
            </div>
            <MathFormula
              latex={`J = \\sum_{k=1}^{${trace.params.k}}\\sum_{x\\in C_k}\\|x - \\mu_k\\|_2^2 = ${step.wcss.toFixed(3)}`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3">
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Centroid Update Shift
            </div>
            <MathFormula
              latex={`\\Delta \\mu = \\|\\mu^{(t+1)} - \\mu^{(t)}\\|_F = ${step.shift.toFixed(4)}`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3 font-mono text-xs space-y-1">
            {step.centroids.map((c, idx) => (
              <div key={idx} className="flex justify-between text-neutral-300 tabular-nums">
                <span>μ{idx + 1} (n={step.cluster_counts[idx]})</span>
                <span className="text-white">({c[0].toFixed(2)}, {c[1].toFixed(2)})</span>
              </div>
            ))}
          </div>
        </div>
      )
    }
    if (trace.algorithm === 'logistic_regression' || trace.algorithm === 'perceptron') {
      const isPerceptron = trace.algorithm === 'perceptron'
      return (
        <div className="space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Linear Decision Boundary
            </div>
            <MathFormula
              latex={`${step.w1.toFixed(3)}x_1 + (${step.w2.toFixed(3)})x_2 + (${step.bias.toFixed(3)}) = 0`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3">
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              {isPerceptron ? 'Misclassified Samples' : 'Binary Cross-Entropy Loss'}
            </div>
            <MathFormula
              latex={
                isPerceptron
                  ? `E = \\sum_i \\mathbb{I}(\\hat{y}_i \\neq y_i) = ${step.loss}`
                  : `\\mathcal{L} = -\\frac{1}{m}\\sum[y\\log p + (1-y)\\log(1-p)] = ${step.loss.toFixed(4)}`
              }
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3">
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Accuracy
            </div>
            <div className="font-mono text-2xl text-white tabular-nums">
              {(step.accuracy * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      )
    }
    if (trace.algorithm === 'decision_tree') {
      return (
        <div className="space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Split Criterion ({step.criterion.toUpperCase()})
            </div>
            <MathFormula
              latex={
                step.criterion === 'entropy'
                  ? `H(D) = -\\sum_k p_k \\log_2 p_k`
                  : `\\text{Gini}(D) = 1 - \\sum_k p_k^2`
              }
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3">
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Impurity Reduction (Information Gain)
            </div>
            <MathFormula
              latex={`\\Delta I = ${step.impurity_before.toFixed(4)} - ${step.impurity_after.toFixed(4)} = ${step.gain.toFixed(4)}`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3 font-mono text-xs text-neutral-300 leading-relaxed">
            {step.note}
          </div>
        </div>
      )
    }
    if (trace.algorithm === 'mlp') {
      return (
        <div className="space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              Forward Pass & Activation ({trace.params.activation.toUpperCase()})
            </div>
            <MathFormula
              latex={`a^{[l]} = ${trace.params.activation}\\big(W^{[l]}a^{[l-1]} + b^{[l]}\\big)`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3">
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              BCE Loss & Accuracy
            </div>
            <MathFormula
              latex={`\\mathcal{L} = ${step.loss.toFixed(4)}, \\quad \\text{Acc} = ${(step.accuracy * 100).toFixed(1)}\\%`}
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3 font-mono text-xs space-y-1">
            <div className="text-[10px] uppercase text-neutral-500 mb-1">
              Backprop Gradient Norms ‖∇W‖₂
            </div>
            {(step.grad_norms || []).map((gn, i) => (
              <div key={i} className="flex justify-between text-neutral-300 tabular-nums">
                <span>Layer {i + 1}</span>
                <span className="text-white">{gn.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </div>
      )
    }
    if (trace.algorithm === 'q_learning' || trace.algorithm === 'sarsa') {
      const isQL = trace.algorithm === 'q_learning'
      return (
        <div className="space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase text-neutral-500 mb-1">
              {isQL ? 'Bellman Off-Policy Update' : 'SARSA On-Policy Update'}
            </div>
            <MathFormula
              latex={
                isQL
                  ? `Q(s,a) \\leftarrow Q + \\alpha\\big[r + \\gamma \\max_{a'} Q(s',a') - Q\\big]`
                  : `Q(s,a) \\leftarrow Q + \\alpha\\big[r + \\gamma Q(s',a') - Q\\big]`
              }
              display={true}
            />
          </div>
          <div className="border-t border-neutral-800 pt-3 font-mono text-xs space-y-1.5 tabular-nums">
            <div className="flex justify-between">
              <span className="text-neutral-500">Transition</span>
              <span className="text-white">
                ({step.prev_agent[0]},{step.prev_agent[1]}) → {step.action} → ({step.agent[0]},{step.agent[1]})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Step Reward (r)</span>
              <span className="text-white">{step.reward}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">TD Target</span>
              <span className="text-white">{step.td_target}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">TD Error (δ)</span>
              <span className="text-white">{step.td_error}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Q-Value Update</span>
              <span className="text-white">
                {step.old_q} → {step.new_q}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Episode Reward</span>
              <span className="text-white">{step.episode_reward_so_far}</span>
            </div>
          </div>
        </div>
      )
    }
    return null
  }

  const renderPrimaryChart = () => {
    if (!trace || !step) return null

    if (trace.algorithm === 'linear_regression') {
      const [lx0, lx1] = trace.data.line_x
      const ly0 = step.theta_0 + step.theta_1 * lx0
      const ly1 = step.theta_0 + step.theta_1 * lx1

      // Build residual segment coordinates separated by nulls
      const resX = []
      const resY = []
      trace.data.x.forEach((xi, i) => {
        resX.push(xi, xi, null)
        resY.push(trace.data.y[i], step.predictions[i], null)
      })

      return (
        <PlotlyChart
          height={340}
          data={[
            {
              type: 'scatter',
              mode: 'lines',
              name: 'Residuals',
              x: resX,
              y: resY,
              line: { color: isLight ? '#94a3b8' : '#525252', width: 1, dash: 'dot' },
              hoverinfo: 'skip',
            },
            {
              type: 'scatter',
              mode: 'markers',
              name: 'Samples',
              x: trace.data.x,
              y: trace.data.y,
              marker: { color: '#3b82f6', size: 7, opacity: 0.85 },
            },
            {
              type: 'scatter',
              mode: 'lines',
              name: 'Hypothesis ŷ',
              x: [lx0, lx1],
              y: [ly0, ly1],
              line: { color: '#f59e0b', width: 2.5 },
            },
          ]}
          layout={{
            title: { text: `FIT LINE · EPOCH ${step.step}`, font: { color: '#fff', size: 11 } },
            xaxis: { title: { text: 'x' }, range: [-3.3, 3.3] },
            yaxis: { title: { text: 'y' }, range: [-8, 10] },
          }}
        />
      )
    }

    if (trace.algorithm === 'kmeans') {
      const groups = Array.from({ length: trace.params.k }, (_, k) => k)
      const traces = groups.map((g) => {
        const idxs = step.assignments.reduce((a, v, i) => (v === g ? [...a, i] : a), [])
        return {
          type: 'scatter',
          mode: 'markers',
          name: `Cluster ${g + 1}`,
          x: idxs.map((i) => trace.data.x[i]),
          y: idxs.map((i) => trace.data.y[i]),
          marker: {
            color: MONO_PALETTE[g % MONO_PALETTE.length],
            symbol: MONO_SYMBOLS[g % MONO_SYMBOLS.length],
            size: 7,
          },
        }
      })
      traces.push({
        type: 'scatter',
        mode: 'markers+text',
        name: 'Centroids',
        x: step.centroids.map((c) => c[0]),
        y: step.centroids.map((c) => c[1]),
        text: step.centroids.map((_, i) => `μ${i + 1}`),
        textposition: 'top center',
        textfont: { color: isLight ? '#0a0a0a' : '#ffffff', size: 11, family: 'JetBrains Mono, monospace' },
        marker: {
          color: '#ef4444',
          size: 14,
          symbol: 'x',
          line: { color: isLight ? '#ffffff' : '#000000', width: 1.5 },
        },
      })
      return (
        <PlotlyChart
          height={340}
          data={traces}
          layout={{
            title: { text: `VORONOI ASSIGNMENTS · ITER ${step.step}`, font: { color: '#fff', size: 11 } },
            xaxis: { title: { text: 'x₁' } },
            yaxis: { title: { text: 'x₂' } },
          }}
        />
      )
    }

    if (trace.algorithm === 'logistic_regression' || trace.algorithm === 'perceptron') {
      const c0 = trace.data.y.reduce((a, v, i) => (v === 0 ? [...a, i] : a), [])
      const c1 = trace.data.y.reduce((a, v, i) => (v === 1 ? [...a, i] : a), [])
      return (
        <PlotlyChart
          height={340}
          data={[
            {
              type: 'scatter',
              mode: 'markers',
              name: 'Class 0',
              x: c0.map((i) => trace.data.x1[i]),
              y: c0.map((i) => trace.data.x2[i]),
              marker: { color: '#3b82f6', symbol: 'square', size: 7 },
            },
            {
              type: 'scatter',
              mode: 'markers',
              name: 'Class 1',
              x: c1.map((i) => trace.data.x1[i]),
              y: c1.map((i) => trace.data.x2[i]),
              marker: { color: '#f59e0b', symbol: 'circle', size: 7 },
            },
            {
              type: 'scatter',
              mode: 'lines',
              name: 'Decision Boundary',
              x: step.boundary.x,
              y: step.boundary.y,
              line: { color: '#10b981', width: 2, dash: 'dash' },
            },
          ]}
          layout={{
            title: { text: `DECISION BOUNDARY · EPOCH ${step.step}`, font: { color: '#fff', size: 11 } },
            xaxis: { title: { text: 'x₁' }, range: trace.data.x_range },
            yaxis: { title: { text: 'x₂' }, range: trace.data.y_range },
          }}
        />
      )
    }

    if (trace.algorithm === 'decision_tree') {
      const splitTraces = (step.splits || []).map((ln, idx) => ({
        type: 'scatter',
        mode: 'lines',
        showlegend: idx === 0,
        name: 'Split Planes',
        x: ln.x,
        y: ln.y,
        line: {
          color: idx === step.splits.length - 1 ? '#ef4444' : isLight ? '#525252' : '#d4d4d4',
          width: 1.5,
          dash: idx === step.splits.length - 1 ? 'solid' : 'dash',
        },
      }))
      const classTraces = [0, 1, 2].map((k) => {
        const idxs = trace.data.y.reduce((a, v, i) => (v === k ? [...a, i] : a), [])
        return {
          type: 'scatter',
          mode: 'markers',
          name: `Class ${k}`,
          x: idxs.map((i) => trace.data.x1[i]),
          y: idxs.map((i) => trace.data.x2[i]),
          marker: { color: MONO_PALETTE[k], symbol: MONO_SYMBOLS[k], size: 7 },
        }
      })
      return (
        <PlotlyChart
          height={340}
          data={[...classTraces, ...splitTraces]}
          layout={{
            title: { text: `FEATURE SPACE PARTITIONS · STEP ${step.step}`, font: { color: '#fff', size: 11 } },
            xaxis: { title: { text: 'x₁' } },
            yaxis: { title: { text: 'x₂' } },
          }}
        />
      )
    }

    if (trace.algorithm === 'mlp') {
      return (
        <div className="space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 px-2">
            Live Network Topology · Solid = w &gt; 0 · Dashed = w &lt; 0 · Fill = Activation
          </div>
          <NetworkGraph
            architecture={trace.params.architecture}
            weights={step.weights}
            activations={step.activations}
            height={320}
          />
        </div>
      )
    }

    if (trace.algorithm === 'q_learning' || trace.algorithm === 'sarsa') {
      return <GridWorldCanvas env={trace.env} step={step} />
    }

    return null
  }

  const renderSecondaryChart = () => {
    if (!trace || !step) return null

    if (trace.algorithm === 'linear_regression') {
      const xs = trace.steps.map((s) => s.step)
      const ys = trace.steps.map((s) => s.mse)
      return (
        <PlotlyChart
          height={230}
          data={[
            {
              type: 'scatter',
              mode: 'lines',
              name: 'MSE Trajectory',
              x: xs,
              y: ys,
              line: { color: isLight ? '#cbd5e1' : '#334155', width: 1.5 },
            },
            {
              type: 'scatter',
              mode: 'lines+markers',
              name: 'Progress',
              x: xs.slice(0, stepIdx + 1),
              y: ys.slice(0, stepIdx + 1),
              line: { color: '#3b82f6', width: 2 },
              marker: { color: '#f59e0b', size: 5 },
            },
          ]}
          layout={{
            title: { text: 'MSE LOSS CONVERGENCE', font: { color: '#fff', size: 11 } },
            xaxis: { title: { text: 'Epoch' } },
            yaxis: { title: { text: 'MSE' } },
          }}
        />
      )
    }

    if (trace.algorithm === 'kmeans') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-800">
          <PlotlyChart
            height={230}
            data={[
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'WCSS',
                x: trace.steps.slice(0, stepIdx + 1).map((s) => s.step),
                y: trace.steps.slice(0, stepIdx + 1).map((s) => s.wcss),
                line: { color: '#3b82f6', width: 2 },
                marker: { color: '#3b82f6', size: 5 },
              },
            ]}
            layout={{
              title: { text: 'INERTIA / WCSS PER ITERATION', font: { color: '#fff', size: 11 } },
              xaxis: { title: { text: 'Iteration' } },
              yaxis: { title: { text: 'WCSS' } },
            }}
          />
          <PlotlyChart
            height={230}
            data={[
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Elbow Curve',
                x: trace.elbow.map((p) => p.k),
                y: trace.elbow.map((p) => p.wcss),
                line: { color: isLight ? '#737373' : '#a3a3a3', width: 1.5, dash: 'dash' },
                marker: {
                  color: trace.elbow.map((p) => (p.k === trace.params.k ? '#f59e0b' : '#3b82f6')),
                  size: trace.elbow.map((p) => (p.k === trace.params.k ? 11 : 6)),
                },
              },
            ]}
            layout={{
              title: { text: 'ELBOW METHOD (WCSS VS K)', font: { color: '#fff', size: 11 } },
              xaxis: { title: { text: 'k (Clusters)' }, dtick: 1 },
              yaxis: { title: { text: 'WCSS' } },
            }}
          />
        </div>
      )
    }

    if (trace.algorithm === 'logistic_regression' || trace.algorithm === 'perceptron') {
      const xs = trace.steps.map((s) => s.step)
      return (
        <PlotlyChart
          height={230}
          data={[
            {
              type: 'scatter',
              mode: 'lines',
              name: trace.algorithm === 'perceptron' ? 'Errors' : 'Log-Loss',
              x: xs.slice(0, stepIdx + 1),
              y: trace.steps.slice(0, stepIdx + 1).map((s) => s.loss),
              line: { color: '#ef4444', width: 2 },
            },
            {
              type: 'scatter',
              mode: 'lines',
              name: 'Accuracy',
              x: xs.slice(0, stepIdx + 1),
              y: trace.steps.slice(0, stepIdx + 1).map((s) => s.accuracy),
              yaxis: 'y2',
              line: { color: '#10b981', width: 1.8, dash: 'dash' },
            },
          ]}
          layout={{
            title: { text: 'LOSS & ACCURACY TRAJECTORY', font: { color: '#fff', size: 11 } },
            xaxis: { title: { text: 'Epoch' } },
            yaxis: { title: { text: 'Loss' } },
            yaxis2: {
              title: { text: 'Accuracy' },
              overlaying: 'y',
              side: 'right',
              range: [0, 1.05],
              gridcolor: 'rgba(0,0,0,0)',
              tickfont: { color: '#a3a3a3', size: 10 },
            },
          }}
        />
      )
    }

    if (trace.algorithm === 'decision_tree') {
      return (
        <div className="p-5 overflow-auto">
          <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 mb-4">
            Decision Tree Structure Snapshot
          </div>
          <div className="flex justify-center min-w-max py-2">
            <TreeNodeView node={step.tree} activeId={step.active_node_id} />
          </div>
        </div>
      )
    }

    if (trace.algorithm === 'mlp') {
      const c0 = trace.data.y.reduce((a, v, i) => (v === 0 ? [...a, i] : a), [])
      const c1 = trace.data.y.reduce((a, v, i) => (v === 1 ? [...a, i] : a), [])
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-800">
          <PlotlyChart
            height={250}
            data={[
              {
                type: 'contour',
                x: trace.data.grid_x,
                y: trace.data.grid_y,
                z: step.boundary_z,
                colorscale: isLight
                  ? [
                      [0, '#dbeafe'],
                      [0.5, '#f5f5f5'],
                      [1, '#fef3c7'],
                    ]
                  : [
                      [0, '#1e3a8a'],
                      [0.5, '#171717'],
                      [1, '#78350f'],
                    ],
                showscale: false,
                contours: { start: 0, end: 1, size: 0.25 },
                line: { width: 0.6, color: isLight ? '#94a3b8' : '#737373' },
              },
              {
                type: 'scatter',
                mode: 'markers',
                name: 'Class 0',
                x: c0.map((i) => trace.data.x1[i]),
                y: c0.map((i) => trace.data.x2[i]),
                marker: { color: '#3b82f6', symbol: 'square', size: 6.5 },
              },
              {
                type: 'scatter',
                mode: 'markers',
                name: 'Class 1',
                x: c1.map((i) => trace.data.x1[i]),
                y: c1.map((i) => trace.data.x2[i]),
                marker: { color: '#f59e0b', symbol: 'circle', size: 6.5 },
              },
            ]}
            layout={{
              title: { text: 'DECISION PROBABILITY SURFACE', font: { color: '#fff', size: 11 } },
              xaxis: { title: { text: 'x₁' } },
              yaxis: { title: { text: 'x₂' } },
            }}
          />
          <PlotlyChart
            height={250}
            data={[
              {
                type: 'scatter',
                mode: 'lines',
                name: 'BCE Loss',
                x: trace.steps.slice(0, stepIdx + 1).map((s) => s.step),
                y: trace.steps.slice(0, stepIdx + 1).map((s) => s.loss),
                line: { color: '#ef4444', width: 2 },
              },
              {
                type: 'scatter',
                mode: 'lines',
                name: 'Accuracy',
                x: trace.steps.slice(0, stepIdx + 1).map((s) => s.step),
                y: trace.steps.slice(0, stepIdx + 1).map((s) => s.accuracy),
                yaxis: 'y2',
                line: { color: '#10b981', width: 1.8, dash: 'dash' },
              },
            ]}
            layout={{
              title: { text: 'TRAINING LOSS & ACCURACY', font: { color: '#fff', size: 11 } },
              xaxis: { title: { text: 'Epoch' } },
              yaxis: { title: { text: 'Loss' } },
              yaxis2: {
                title: { text: 'Acc' },
                overlaying: 'y',
                side: 'right',
                range: [0, 1.05],
                gridcolor: 'rgba(0,0,0,0)',
                tickfont: { color: '#a3a3a3', size: 10 },
              },
            }}
          />
        </div>
      )
    }

    if (trace.algorithm === 'q_learning' || trace.algorithm === 'sarsa') {
      const eps = (trace.episode_rewards || []).map((_, i) => i + 1)
      return (
        <PlotlyChart
          height={230}
          data={[
            {
              type: 'scatter',
              mode: 'lines+markers',
              name: 'Episode Return',
              x: eps,
              y: trace.episode_rewards,
              line: { color: '#10b981', width: 1.8 },
              marker: {
                color: eps.map((ep) => (ep === step.episode ? '#f59e0b' : '#10b981')),
                size: eps.map((ep) => (ep === step.episode ? 10 : 5)),
              },
            },
          ]}
          layout={{
            title: { text: 'EPISODE REWARD CURVE', font: { color: '#fff', size: 11 } },
            xaxis: { title: { text: 'Episode' } },
            yaxis: { title: { text: 'Total Reward' } },
          }}
        />
      )
    }

    return null
  }

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        index="05"
        title="Interactive Playground"
        subtitle="Custom step-by-step trace engines with playback controls and a live KaTeX mathematical laboratory."
      />

      {/* Algorithm Selector Tabs */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap border-b border-neutral-800 divide-x divide-neutral-800 bg-black">
        {PLAYGROUND_ALGOS.map((a) => (
          <button
            key={a.id}
            onClick={() => setAlgoId(a.id)}
            className={`px-4 py-2.5 text-[11px] font-mono uppercase cursor-pointer shrink-0 whitespace-nowrap ${
              algoId === a.id
                ? 'bg-white text-black font-medium'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>

      {/* Playback Controls Toolbar */}
      <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3 sm:gap-4 bg-black">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setPlaying(false)
              setStepIdx(0)
            }}
            title="Reset"
            aria-label="Reset"
            className="p-2.5 sm:p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setPlaying(false)
              setStepIdx((p) => Math.max(0, p - 1))
            }}
            title="Previous Step"
            aria-label="Previous step"
            className="p-2.5 sm:p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              if (stepIdx >= maxStep) setStepIdx(0)
              setPlaying((p) => !p)
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] sm:min-h-0 bg-white text-black hover:bg-neutral-200 text-xs font-mono uppercase cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Start'}
          </button>
          <button
            onClick={() => {
              setPlaying(false)
              setStepIdx((p) => Math.min(maxStep, p + 1))
            }}
            title="Next Step"
            aria-label="Next step"
            className="p-2.5 sm:p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="order-3 w-full sm:order-none sm:flex-1 sm:max-w-md flex items-center gap-3 font-mono text-xs">
          <span className="text-neutral-500 uppercase whitespace-nowrap">Step</span>
          <input
            type="range"
            min={0}
            max={maxStep}
            value={stepIdx}
            onChange={(e) => {
              setPlaying(false)
              setStepIdx(Number(e.target.value))
            }}
            className="w-full"
          />
          <span className="text-white tabular-nums w-14 sm:w-16 text-right shrink-0">
            {stepIdx}/{maxStep}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-neutral-500 uppercase">Speed</span>
          <input
            type="range"
            min={60}
            max={800}
            step={20}
            value={860 - speedMs}
            onChange={(e) => setSpeedMs(860 - Number(e.target.value))}
            className="w-20 sm:w-24"
          />
          <span className="text-neutral-300 tabular-nums w-12 sm:w-14 text-right">{speedMs}ms</span>
        </div>
      </div>

      {error && (
        <div className="px-4 sm:px-8 py-3 border-b border-neutral-800 bg-neutral-950 font-mono text-xs text-white break-words">
          ERROR · {error}
        </div>
      )}

      {/* Main Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-neutral-800 flex-1">
        {/* Visualizations */}
        <div className="xl:col-span-8 divide-y divide-neutral-800 min-w-0">
          <div className="p-2.5 sm:p-4">
            {loading ? (
              <div className="h-[340px] flex items-center justify-center font-mono text-xs text-neutral-500">
                Computing step-by-step trace...
              </div>
            ) : (
              renderPrimaryChart()
            )}
          </div>
          <div className="p-0 min-w-0">{renderSecondaryChart()}</div>
        </div>

        {/* Live Mathematical Lab + Parameters */}
        <div className="xl:col-span-4 divide-y divide-neutral-800 min-w-0">
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                Live Mathematical Laboratory
              </div>
              <div className="text-[10px] font-mono text-white tabular-nums shrink-0">
                {step?.label || '—'}
              </div>
            </div>
            {renderMathLab()}
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              Hyperparameters
            </div>
            <div className="space-y-3 font-mono text-xs">
              {(algoId === 'linear_regression' ||
                algoId === 'logistic_regression' ||
                algoId === 'perceptron') && (
                <>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Learning Rate (α)</span>
                      <span className="text-white tabular-nums">{lr.toFixed(3)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.01}
                      max={0.2}
                      step={0.01}
                      value={lr}
                      onChange={(e) => setLr(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Epochs</span>
                      <span className="text-white tabular-nums">{epochs}</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={5}
                      value={epochs}
                      onChange={(e) => setEpochs(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </>
              )}

              {algoId === 'linear_regression' && (
                <div>
                  <div className="flex justify-between text-neutral-400 mb-1">
                    <span>Noise (σ)</span>
                    <span className="text-white tabular-nums">{noise.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={3.5}
                    step={0.1}
                    value={noise}
                    onChange={(e) => setNoise(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              )}

              {algoId === 'kmeans' && (
                <div>
                  <div className="flex justify-between text-neutral-400 mb-1">
                    <span>Clusters (k)</span>
                    <span className="text-white tabular-nums">{kClusters}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={6}
                    step={1}
                    value={kClusters}
                    onChange={(e) => setKClusters(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              )}

              {algoId === 'decision_tree' && (
                <>
                  <div>
                    <div className="text-neutral-400 mb-1.5">Split Criterion</div>
                    <div className="grid grid-cols-2 border border-neutral-800 divide-x divide-neutral-800">
                      {['gini', 'entropy'].map((c) => (
                        <button
                          key={c}
                          onClick={() => setCriterion(c)}
                          className={`py-1.5 uppercase cursor-pointer ${
                            criterion === c
                              ? 'bg-white text-black font-medium'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Max Depth</span>
                      <span className="text-white tabular-nums">{maxDepth}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={4}
                      step={1}
                      value={maxDepth}
                      onChange={(e) => setMaxDepth(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </>
              )}

              {algoId === 'mlp' && (
                <>
                  <div>
                    <div className="text-neutral-400 mb-1.5">Dataset</div>
                    <div className="grid grid-cols-3 border border-neutral-800 divide-x divide-neutral-800">
                      {['moons', 'circles', 'xor'].map((d) => (
                        <button
                          key={d}
                          onClick={() => setMlpDataset(d)}
                          className={`py-1.5 uppercase cursor-pointer ${
                            mlpDataset === d
                              ? 'bg-white text-black font-medium'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-400 mb-1.5">Activation</div>
                    <div className="grid grid-cols-3 border border-neutral-800 divide-x divide-neutral-800">
                      {['tanh', 'relu', 'sigmoid'].map((act) => (
                        <button
                          key={act}
                          onClick={() => setMlpActivation(act)}
                          className={`py-1.5 uppercase cursor-pointer ${
                            mlpActivation === act
                              ? 'bg-white text-black font-medium'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {act}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-400 mb-1.5">Hidden Layers (CSV)</div>
                    <select
                      value={mlpHidden}
                      onChange={(e) => setMlpHidden(e.target.value)}
                      className="w-full bg-black border border-neutral-800 text-white px-3 py-1.5 text-xs font-mono"
                    >
                      <option value="4">[4] — Single Layer</option>
                      <option value="6,4">[6, 4] — Two Layers</option>
                      <option value="8,6,4">[8, 6, 4] — Deep 3-Layer</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Epochs</span>
                      <span className="text-white tabular-nums">{epochs}</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={90}
                      step={5}
                      value={epochs}
                      onChange={(e) => setEpochs(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </>
              )}

              {(algoId === 'q_learning' || algoId === 'sarsa') && (
                <>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Learning Rate (α)</span>
                      <span className="text-white tabular-nums">{rlAlpha.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.9}
                      step={0.05}
                      value={rlAlpha}
                      onChange={(e) => setRlAlpha(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Discount Factor (γ)</span>
                      <span className="text-white tabular-nums">{rlGamma.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={0.99}
                      step={0.01}
                      value={rlGamma}
                      onChange={(e) => setRlGamma(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Exploration (ε)</span>
                      <span className="text-white tabular-nums">{rlEpsilon.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.6}
                      step={0.05}
                      value={rlEpsilon}
                      onChange={(e) => setRlEpsilon(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-neutral-400 mb-1">
                      <span>Episodes</span>
                      <span className="text-white tabular-nums">{rlEpisodes}</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={70}
                      step={5}
                      value={rlEpisodes}
                      onChange={(e) => setRlEpisodes(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </>
              )}

              <div>
                <div className="flex justify-between text-neutral-400 mb-1">
                  <span>Random Seed</span>
                  <span className="text-white tabular-nums">{seed}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={100}
                  step={1}
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            <button
              onClick={() => loadTrace(algoId)}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 border border-white text-white hover:bg-white hover:text-black text-xs font-mono uppercase cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Recompute Trace
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
