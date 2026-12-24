# ML Studio — Interactive Machine Learning Visualizer

A full-stack educational machine learning platform built with a strict **Monochrome Scientific UI** (`#000000` canvas, `#ffffff` crisp active states, `neutral-800` hairline grids, `font-mono tabular-nums` metrics, and monochrome Plotly.js charts).

## Key Features

- **Dataset Manager & Explorer (`/api/datasets`)**:
  - 6 built-in datasets (`Iris`, `Wine`, `Breast Cancer`, `Diabetes`, `California Housing`, `Digits`)
  - 4 parameterized synthetic generators (`Moons`, `Circles`, `Blobs`, `Linear Regression`)
  - Custom CSV upload with automatic schema detection, missing cell counts, per-column summary statistics, 20-row preview, and monochrome Plotly distribution charts (min/median/max)
- **Preprocessing Engine (`/api/preprocessing`)**:
  - Duplicate removal, missing value strategies (`drop`, `mean`, `median`, `mode`)
  - Label & One-Hot encoding, `StandardScaler` & `MinMaxScaler`
  - Outlier detection & removal (`IQR`, `Z-Score`)
  - Feature/target selection, train-test split slider, and live before/after dataset diffs
- **Centralized Algorithm Registry (`/api/algorithms`)**:
  - 37 registered algorithms across **Regression** (11), **Classification** (11), **Clustering** (5), **Dimensionality Reduction** (3), **Ensemble** (3), **Neural Networks / PyTorch** (2), and **Reinforcement Learning** (2)
  - KaTeX objective formulas, complexity annotations, instant execution, and "Open in Playground" routing
- **Step-by-Step Interactive Playground & Math Lab**:
  - Custom Python trace engines (not `.fit()` wrappers) returning per-step snapshots for:
    - **Linear Regression** (Batch Gradient Descent: `θ₀`, `θ₁`, MSE, residuals, gradients)
    - **K-Means Clustering** (centroids, assignments, WCSS, and Elbow Method curve)
    - **Logistic Regression & Perceptron** (weights, decision boundary, loss/accuracy)
    - **Decision Tree** (Gini/Entropy splits, information gain, live tree structure)
    - **PyTorch MLP** (configurable hidden layers, activations, live weight/activation SVG topology, gradient norms, probability contour)
    - **GridWorld RL** (Q-Learning & SARSA agent-environment simulator, Q-table heatmap, policy arrows, episode reward curve)
  - Full playback controls: Start, Pause, Previous/Next Step, Reset, Step scrubber, and Speed slider
  - Live KaTeX mathematical laboratory updating with the active step's numerical values
- **Evaluation Engine, SQLite History & Algorithm Race (`/api/evaluate`, `/api/race`, `/api/experiments`)**:
  - Regression (`MAE`, `MSE`, `RMSE`, `R²`, `Adjusted R²`, residual plots)
  - Classification (`Accuracy`, `Precision`, `Recall`, `F1`, `ROC-AUC`, Confusion Matrix heatmap, ROC curve, 2D decision boundaries)
  - Clustering (`Silhouette`, `Davies-Bouldin`, `Calinski-Harabasz`, `Inertia`)
  - Side-by-side multi-model Algorithm Race with execution timing and persistent SQLite (`ml_studio.db`) history

## Architecture

```text
├── backend/
│   ├── main.py                  # FastAPI app, CORS (5173), routers
│   ├── database.py              # SQLite ml_studio.db experiment history
│   ├── datasets/                # Built-in loaders, synthetic generators, CSV profiler
│   ├── preprocessing/           # Cleaning, encoding, scaling, outlier & split engine
│   ├── algorithms/              # Registry (37), executor, custom & Deep/RL trace engines
│   └── evaluation/              # Metrics, confusion/ROC/residuals, Algorithm Race
├── frontend/
│   └── src/
│       ├── components/          # Sidebar, PageHeader, StatCell, DataTable, MathFormula
│       ├── pages/               # Dashboard, DatasetExplorer, PreprocessingStudio,
│       │                        # AlgorithmExplorer, Playground, AlgorithmRace
│       ├── services/            # REST API client (api.js)
│       └── visualizations/      # Monochrome PlotlyChart, DistributionChart,
│                                # NetworkGraph (SVG), GridWorldCanvas
└── requirements.txt
```

## Quick Start

### 1. Backend Setup (FastAPI)

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

API health check: `http://127.0.0.1:8000/api/health`  
Interactive Swagger docs: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173` (or `http://localhost:5173`).

## Design Language

- Pure black `#000000` backgrounds, `#ffffff` primary text and inverted active states
- Sharp 1px `neutral-800` borders and hairline-divided grids (`divide-x`, `divide-y`)
- Zero gradients, zero neon/blue/slate tints, zero rounded-card bloat
- Monospace tabular numerals (`font-mono tabular-nums`) across all metrics, tables, and charts
