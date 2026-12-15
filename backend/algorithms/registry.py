from __future__ import annotations

from typing import Any, Dict, List

ALGORITHM_REGISTRY: Dict[str, Dict[str, Any]] = {
    # ───────────────────────── REGRESSION (11) ─────────────────────────
    "linear_regression": {
        "id": "linear_regression",
        "name": "Linear Regression",
        "category": "regression",
        "description": "Ordinary least squares single-feature regression modeling a linear relationship between x and y.",
        "formula": r"\hat{y} = \theta_0 + \theta_1 x, \quad J(\theta) = \frac{1}{m}\sum_{i=1}^{m}(\hat{y}^{(i)} - y^{(i)})^2",
        "playground_id": "linear_regression",
        "complexity": "O(n)",
        "default_params": {},
        "param_schema": [],
    },
    "multiple_linear_regression": {
        "id": "multiple_linear_regression",
        "name": "Multiple Linear Regression",
        "category": "regression",
        "description": "Extends OLS linear regression to multiple explanatory variables via the normal equation.",
        "formula": r"\hat{y} = X\beta + \varepsilon, \quad \hat{\beta} = (X^\top X)^{-1}X^\top y",
        "playground_id": None,
        "complexity": "O(np² + p³)",
        "default_params": {},
        "param_schema": [],
    },
    "polynomial_regression": {
        "id": "polynomial_regression",
        "name": "Polynomial Regression",
        "category": "regression",
        "description": "Expands features into polynomial basis terms of degree d before fitting linear regression.",
        "formula": r"\hat{y} = \beta_0 + \sum_{k=1}^{d} \beta_k x^k",
        "playground_id": None,
        "complexity": "O(nd²)",
        "default_params": {"degree": 2},
        "param_schema": [
            {"name": "degree", "type": "int", "min": 2, "max": 5, "step": 1, "default": 2}
        ],
    },
    "ridge_regression": {
        "id": "ridge_regression",
        "name": "Ridge Regression",
        "category": "regression",
        "description": "L2-regularized linear regression that shrinks large coefficients to reduce variance.",
        "formula": r"J(\beta) = \|y - X\beta\|_2^2 + \alpha\|\beta\|_2^2",
        "playground_id": None,
        "complexity": "O(np²)",
        "default_params": {"alpha": 1.0},
        "param_schema": [
            {"name": "alpha", "type": "float", "min": 0.01, "max": 100.0, "step": 0.1, "default": 1.0}
        ],
    },
    "lasso_regression": {
        "id": "lasso_regression",
        "name": "Lasso Regression",
        "category": "regression",
        "description": "L1-regularized linear regression that induces sparsity by driving irrelevant weights to zero.",
        "formula": r"J(\beta) = \frac{1}{2m}\|y - X\beta\|_2^2 + \alpha\|\beta\|_1",
        "playground_id": None,
        "complexity": "O(np·t)",
        "default_params": {"alpha": 0.1},
        "param_schema": [
            {"name": "alpha", "type": "float", "min": 0.001, "max": 10.0, "step": 0.05, "default": 0.1}
        ],
    },
    "elastic_net": {
        "id": "elastic_net",
        "name": "Elastic Net",
        "category": "regression",
        "description": "Combines L1 and L2 penalties for balanced sparsity and grouped feature selection.",
        "formula": r"J(\beta) = \frac{1}{2m}\|y - X\beta\|_2^2 + \alpha\rho\|\beta\|_1 + \frac{\alpha(1-\rho)}{2}\|\beta\|_2^2",
        "playground_id": None,
        "complexity": "O(np·t)",
        "default_params": {"alpha": 0.1, "l1_ratio": 0.5},
        "param_schema": [
            {"name": "alpha", "type": "float", "min": 0.001, "max": 10.0, "step": 0.05, "default": 0.1},
            {"name": "l1_ratio", "type": "float", "min": 0.0, "max": 1.0, "step": 0.1, "default": 0.5},
        ],
    },
    "decision_tree_reg": {
        "id": "decision_tree_reg",
        "name": "Decision Tree Regressor",
        "category": "regression",
        "description": "Recursive axis-aligned partitioning minimizing variance (MSE) inside each leaf region.",
        "formula": r"\text{MSE}_{\text{split}} = \frac{n_L}{n}\text{MSE}_L + \frac{n_R}{n}\text{MSE}_R",
        "playground_id": "decision_tree",
        "complexity": "O(np log n)",
        "default_params": {"max_depth": 5},
        "param_schema": [
            {"name": "max_depth", "type": "int", "min": 1, "max": 15, "step": 1, "default": 5}
        ],
    },
    "random_forest_reg": {
        "id": "random_forest_reg",
        "name": "Random Forest Regressor",
        "category": "regression",
        "description": "Bagged ensemble of decorrelated regression trees averaged to lower variance.",
        "formula": r"\hat{y} = \frac{1}{B}\sum_{b=1}^{B} T_b(x)",
        "playground_id": None,
        "complexity": "O(B·np log n)",
        "default_params": {"n_estimators": 80, "max_depth": 8},
        "param_schema": [
            {"name": "n_estimators", "type": "int", "min": 10, "max": 300, "step": 10, "default": 80},
            {"name": "max_depth", "type": "int", "min": 2, "max": 20, "step": 1, "default": 8},
        ],
    },
    "gradient_boosting_reg": {
        "id": "gradient_boosting_reg",
        "name": "Gradient Boosting Regressor",
        "category": "regression",
        "description": "Sequentially fits shallow trees to the negative gradient (residuals) of the loss.",
        "formula": r"F_m(x) = F_{m-1}(x) + \eta h_m(x), \quad h_m \approx -\frac{\partial L}{\partial F_{m-1}}",
        "playground_id": None,
        "complexity": "O(M·np log n)",
        "default_params": {"n_estimators": 80, "learning_rate": 0.1, "max_depth": 3},
        "param_schema": [
            {"name": "n_estimators", "type": "int", "min": 10, "max": 300, "step": 10, "default": 80},
            {"name": "learning_rate", "type": "float", "min": 0.01, "max": 0.5, "step": 0.01, "default": 0.1},
        ],
    },
    "svr": {
        "id": "svr",
        "name": "Support Vector Regressor (SVR)",
        "category": "regression",
        "description": "Fits a tube of width ε around the data while penalizing only deviations outside it.",
        "formula": r"\min \frac{1}{2}\|w\|^2 + C\sum_{i}(\xi_i + \xi_i^*), \quad |y_i - f(x_i)| \le \varepsilon + \xi_i",
        "playground_id": None,
        "complexity": "O(n²) – O(n³)",
        "default_params": {"C": 1.0, "epsilon": 0.1, "kernel": "rbf"},
        "param_schema": [
            {"name": "C", "type": "float", "min": 0.1, "max": 50.0, "step": 0.5, "default": 1.0},
            {"name": "epsilon", "type": "float", "min": 0.01, "max": 1.0, "step": 0.05, "default": 0.1},
        ],
    },
    "knn_reg": {
        "id": "knn_reg",
        "name": "KNN Regressor",
        "category": "regression",
        "description": "Non-parametric regressor predicting the mean target of the k nearest training points.",
        "formula": r"\hat{y}(x) = \frac{1}{k}\sum_{x_i \in \mathcal{N}_k(x)} y_i",
        "playground_id": None,
        "complexity": "O(np)",
        "default_params": {"n_neighbors": 5},
        "param_schema": [
            {"name": "n_neighbors", "type": "int", "min": 1, "max": 25, "step": 1, "default": 5}
        ],
    },

    # ───────────────────────── CLASSIFICATION (11) ─────────────────────────
    "logistic_regression": {
        "id": "logistic_regression",
        "name": "Logistic Regression",
        "category": "classification",
        "description": "Linear classifier passing affine logits through a sigmoid function to model class probabilities.",
        "formula": r"P(y=1|x) = \sigma(w^\top x + b) = \frac{1}{1+e^{-(w^\top x + b)}}",
        "playground_id": "logistic_regression",
        "complexity": "O(np·t)",
        "default_params": {"C": 1.0},
        "param_schema": [
            {"name": "C", "type": "float", "min": 0.01, "max": 20.0, "step": 0.1, "default": 1.0}
        ],
    },
    "knn_clf": {
        "id": "knn_clf",
        "name": "K-Nearest Neighbors (KNN)",
        "category": "classification",
        "description": "Instance-based classifier assigning labels by majority vote among the k closest neighbors.",
        "formula": r"\hat{y} = \arg\max_c \sum_{x_i \in \mathcal{N}_k(x)} \mathbb{I}(y_i = c)",
        "playground_id": None,
        "complexity": "O(np)",
        "default_params": {"n_neighbors": 5},
        "param_schema": [
            {"name": "n_neighbors", "type": "int", "min": 1, "max": 25, "step": 1, "default": 5}
        ],
    },
    "decision_tree_clf": {
        "id": "decision_tree_clf",
        "name": "Decision Tree Classifier",
        "category": "classification",
        "description": "Hierarchical splits maximizing node purity via Gini impurity or Shannon entropy.",
        "formula": r"\text{Gini}(D) = 1 - \sum_{k=1}^{K} p_k^2, \quad H(D) = -\sum_{k=1}^{K} p_k \log_2 p_k",
        "playground_id": "decision_tree",
        "complexity": "O(np log n)",
        "default_params": {"max_depth": 4, "criterion": "gini"},
        "param_schema": [
            {"name": "max_depth", "type": "int", "min": 1, "max": 12, "step": 1, "default": 4}
        ],
    },
    "random_forest_clf": {
        "id": "random_forest_clf",
        "name": "Random Forest Classifier",
        "category": "classification",
        "description": "Ensemble of randomized decision trees aggregated by majority vote or mean probability.",
        "formula": r"\hat{y} = \arg\max_c \frac{1}{B}\sum_{b=1}^{B} P_b(y=c|x)",
        "playground_id": None,
        "complexity": "O(B·np log n)",
        "default_params": {"n_estimators": 80, "max_depth": 8},
        "param_schema": [
            {"name": "n_estimators", "type": "int", "min": 10, "max": 300, "step": 10, "default": 80},
            {"name": "max_depth", "type": "int", "min": 2, "max": 20, "step": 1, "default": 8},
        ],
    },
    "svm": {
        "id": "svm",
        "name": "Support Vector Machine (SVM)",
        "category": "classification",
        "description": "Maximum-margin hyperplane classifier with optional kernel trick for non-linear boundaries.",
        "formula": r"\min_{w,b} \frac{1}{2}\|w\|^2 + C\sum_{i=1}^{m}\xi_i \quad \text{s.t. } y_i(w^\top \phi(x_i) + b) \ge 1 - \xi_i",
        "playground_id": None,
        "complexity": "O(n²) – O(n³)",
        "default_params": {"C": 1.0, "kernel": "rbf"},
        "param_schema": [
            {"name": "C", "type": "float", "min": 0.1, "max": 20.0, "step": 0.2, "default": 1.0}
        ],
    },
    "naive_bayes": {
        "id": "naive_bayes",
        "name": "Gaussian Naive Bayes",
        "category": "classification",
        "description": "Generative Bayesian classifier assuming conditional independence across Gaussian features.",
        "formula": r"P(y|x) \propto P(y)\prod_{j=1}^{p} \mathcal{N}(x_j \mid \mu_{y,j}, \sigma_{y,j}^2)",
        "playground_id": None,
        "complexity": "O(np)",
        "default_params": {},
        "param_schema": [],
    },
    "gradient_boosting_clf": {
        "id": "gradient_boosting_clf",
        "name": "Gradient Boosting Classifier",
        "category": "classification",
        "description": "Additive stage-wise boosting fitting trees to pseudo-residuals of log-loss.",
        "formula": r"F_m(x) = F_{m-1}(x) + \eta h_m(x)",
        "playground_id": None,
        "complexity": "O(M·np log n)",
        "default_params": {"n_estimators": 80, "learning_rate": 0.1},
        "param_schema": [
            {"name": "n_estimators", "type": "int", "min": 10, "max": 300, "step": 10, "default": 80},
            {"name": "learning_rate", "type": "float", "min": 0.01, "max": 0.5, "step": 0.01, "default": 0.1},
        ],
    },
    "adaboost": {
        "id": "adaboost",
        "name": "AdaBoost",
        "category": "classification",
        "description": "Adaptive boosting re-weighting misclassified samples across weak learners.",
        "formula": r"H(x) = \operatorname{sign}\left(\sum_{t=1}^{T} \alpha_t h_t(x)\right), \quad \alpha_t = \frac{1}{2}\ln\frac{1-\varepsilon_t}{\varepsilon_t}",
        "playground_id": None,
        "complexity": "O(T·np)",
        "default_params": {"n_estimators": 50, "learning_rate": 1.0},
        "param_schema": [
            {"name": "n_estimators", "type": "int", "min": 10, "max": 200, "step": 10, "default": 50}
        ],
    },
    "lda": {
        "id": "lda",
        "name": "Linear Discriminant Analysis (LDA)",
        "category": "classification",
        "description": "Projects features to maximize between-class variance relative to shared within-class covariance.",
        "formula": r"J(w) = \frac{w^\top S_B w}{w^\top S_W w}",
        "playground_id": None,
        "complexity": "O(np² + p³)",
        "default_params": {},
        "param_schema": [],
    },
    "qda": {
        "id": "qda",
        "name": "Quadratic Discriminant Analysis (QDA)",
        "category": "classification",
        "description": "Generative classifier with class-specific covariance matrices producing quadratic boundaries.",
        "formula": r"\delta_k(x) = -\frac{1}{2}\ln|\Sigma_k| - \frac{1}{2}(x-\mu_k)^\top \Sigma_k^{-1}(x-\mu_k) + \ln\pi_k",
        "playground_id": None,
        "complexity": "O(Knp²)",
        "default_params": {},
        "param_schema": [],
    },
    "perceptron_clf": {
        "id": "perceptron_clf",
        "name": "Perceptron",
        "category": "classification",
        "description": "Classic online linear threshold classifier updated on misclassified examples.",
        "formula": r"\hat{y} = \operatorname{sign}(w^\top x + b), \quad w \leftarrow w + \eta (y_i - \hat{y}_i)x_i",
        "playground_id": "perceptron",
        "complexity": "O(np·t)",
        "default_params": {"max_iter": 1000},
        "param_schema": [],
    },

    # ───────────────────────── CLUSTERING (5) ─────────────────────────
    "kmeans": {
        "id": "kmeans",
        "name": "K-Means Clustering",
        "category": "clustering",
        "description": "Partitions observations into k Voronoi cells by iteratively minimizing within-cluster squared distance.",
        "formula": r"\min_{\{\mu_k\}} \sum_{k=1}^{K} \sum_{x \in C_k} \|x - \mu_k\|_2^2",
        "playground_id": "kmeans",
        "complexity": "O(nkt)",
        "default_params": {"n_clusters": 3},
        "param_schema": [
            {"name": "n_clusters", "type": "int", "min": 2, "max": 8, "step": 1, "default": 3}
        ],
    },
    "hierarchical": {
        "id": "hierarchical",
        "name": "Hierarchical (Agglomerative)",
        "category": "clustering",
        "description": "Bottom-up linkage clustering merging closest pairs into a dendrogram hierarchy.",
        "formula": r"d(A, B) = \min/\max/\text{avg}\, d(x, y) \;\forall x \in A, y \in B",
        "playground_id": None,
        "complexity": "O(n² log n)",
        "default_params": {"n_clusters": 3, "linkage": "ward"},
        "param_schema": [
            {"name": "n_clusters", "type": "int", "min": 2, "max": 8, "step": 1, "default": 3}
        ],
    },
    "dbscan": {
        "id": "dbscan",
        "name": "DBSCAN",
        "category": "clustering",
        "description": "Density-based spatial clustering capable of arbitrary shapes and explicit noise outlier detection.",
        "formula": r"N_\varepsilon(p) = \{q \in D : \text{dist}(p, q) \le \varepsilon\}, \quad |N_\varepsilon(p)| \ge \text{MinPts}",
        "playground_id": None,
        "complexity": "O(n log n)",
        "default_params": {"eps": 0.5, "min_samples": 5},
        "param_schema": [
            {"name": "eps", "type": "float", "min": 0.1, "max": 2.5, "step": 0.05, "default": 0.5},
            {"name": "min_samples", "type": "int", "min": 2, "max": 20, "step": 1, "default": 5},
        ],
    },
    "gmm": {
        "id": "gmm",
        "name": "Gaussian Mixture Models (GMM)",
        "category": "clustering",
        "description": "Soft probabilistic clustering modeling data as a weighted sum of Gaussian components via EM.",
        "formula": r"p(x) = \sum_{k=1}^{K} \pi_k \mathcal{N}(x \mid \mu_k, \Sigma_k)",
        "playground_id": None,
        "complexity": "O(nkp²t)",
        "default_params": {"n_components": 3},
        "param_schema": [
            {"name": "n_components", "type": "int", "min": 2, "max": 8, "step": 1, "default": 3}
        ],
    },
    "mean_shift": {
        "id": "mean_shift",
        "name": "Mean Shift",
        "category": "clustering",
        "description": "Mode-seeking non-parametric clustering shifting points toward local kernel density maxima.",
        "formula": r"m(x) = \frac{\sum_i K(\|x_i - x\|/h) x_i}{\sum_i K(\|x_i - x\|/h)} - x",
        "playground_id": None,
        "complexity": "O(n²t)",
        "default_params": {},
        "param_schema": [],
    },

    # ───────────────────────── DIMENSIONALITY REDUCTION (3) ─────────────────────────
    "pca": {
        "id": "pca",
        "name": "Principal Component Analysis (PCA)",
        "category": "dimensionality_reduction",
        "description": "Orthogonal linear projection capturing maximum data variance along top eigenvectors of covariance.",
        "formula": r"\Sigma v_k = \lambda_k v_k, \quad Z = X V_d",
        "playground_id": None,
        "complexity": "O(np² + p³)",
        "default_params": {"n_components": 2},
        "param_schema": [
            {"name": "n_components", "type": "int", "min": 2, "max": 3, "step": 1, "default": 2}
        ],
    },
    "kernel_pca": {
        "id": "kernel_pca",
        "name": "Kernel PCA",
        "category": "dimensionality_reduction",
        "description": "Non-linear dimensionality reduction performing PCA inside an implicit reproducing kernel Hilbert space.",
        "formula": r"K_{ij} = \phi(x_i)^\top \phi(x_j), \quad \tilde{K} \alpha = \lambda \alpha",
        "playground_id": None,
        "complexity": "O(n³)",
        "default_params": {"n_components": 2, "kernel": "rbf"},
        "param_schema": [
            {"name": "n_components", "type": "int", "min": 2, "max": 3, "step": 1, "default": 2}
        ],
    },
    "tsne": {
        "id": "tsne",
        "name": "t-SNE",
        "category": "dimensionality_reduction",
        "description": "Manifold embedding minimizing KL divergence between high- and low-dimensional neighborhood probabilities.",
        "formula": r"C = \sum_i \text{KL}(P_i \| Q_i) = \sum_{i \neq j} p_{j|i} \log \frac{p_{j|i}}{q_{j|i}}",
        "playground_id": None,
        "complexity": "O(n²)",
        "default_params": {"n_components": 2, "perplexity": 30},
        "param_schema": [
            {"name": "perplexity", "type": "int", "min": 5, "max": 50, "step": 5, "default": 30}
        ],
    },

    # ───────────────────────── ENSEMBLE (3) ─────────────────────────
    "bagging": {
        "id": "bagging",
        "name": "Bagging Classifier",
        "category": "ensemble",
        "description": "Bootstrap aggregating of independent base trees trained on resampled subsets with replacement.",
        "formula": r"\hat{y} = \text{mode}\{h_1(x), h_2(x), \dots, h_B(x)\}",
        "playground_id": None,
        "complexity": "O(B·np log n)",
        "default_params": {"n_estimators": 40},
        "param_schema": [
            {"name": "n_estimators", "type": "int", "min": 10, "max": 150, "step": 10, "default": 40}
        ],
    },
    "voting": {
        "id": "voting",
        "name": "Voting Classifier",
        "category": "ensemble",
        "description": "Combines heterogeneous estimators (Logistic Regression, SVM, Random Forest) via soft voting.",
        "formula": r"\hat{y} = \arg\max_c \sum_{j=1}^{M} w_j P_j(y=c|x)",
        "playground_id": None,
        "complexity": "O(∑Mⱼ)",
        "default_params": {"voting": "soft"},
        "param_schema": [],
    },
    "stacking": {
        "id": "stacking",
        "name": "Stacking Classifier",
        "category": "ensemble",
        "description": "Trains diverse base models whose out-of-fold predictions feed a meta-learner classifier.",
        "formula": r"\hat{y} = g\big(h_1(x), h_2(x), \dots, h_M(x)\big)",
        "playground_id": None,
        "complexity": "O(K·∑Mⱼ)",
        "default_params": {},
        "param_schema": [],
    },

    # ───────────────────────── NEURAL NETWORKS (2) ─────────────────────────
    "pytorch_perceptron": {
        "id": "pytorch_perceptron",
        "name": "Perceptron (PyTorch)",
        "category": "neural_networks",
        "description": "Single-layer PyTorch neuron trained with binary cross-entropy and automatic differentiation.",
        "formula": r"\hat{y} = \sigma(Wx + b), \quad \nabla_W \mathcal{L} = \frac{\partial \mathcal{L}}{\partial W}",
        "playground_id": "mlp",
        "complexity": "O(np·E)",
        "default_params": {"epochs": 40, "learning_rate": 0.05},
        "param_schema": [],
    },
    "pytorch_mlp": {
        "id": "pytorch_mlp",
        "name": "Feedforward Neural Network (MLP)",
        "category": "neural_networks",
        "description": "Multi-layer PyTorch perceptron with configurable hidden layers, activations, and live backprop tracking.",
        "formula": r"a^{[l]} = f(W^{[l]} a^{[l-1]} + b^{[l]}), \quad W \leftarrow W - \eta \frac{\partial \mathcal{L}}{\partial W}",
        "playground_id": "mlp",
        "complexity": "O(E·n∑dₗdₗ₊₁)",
        "default_params": {"hidden_layers": [6, 4], "activation": "tanh", "epochs": 50, "learning_rate": 0.05},
        "param_schema": [],
    },

    # ───────────────────────── REINFORCEMENT LEARNING (2) ─────────────────────────
    "q_learning": {
        "id": "q_learning",
        "name": "Q-Learning (GridWorld)",
        "category": "reinforcement_learning",
        "description": "Off-policy temporal-difference control learning optimal action values Q(s, a) in a GridWorld MDP.",
        "formula": r"Q(s,a) \leftarrow Q(s,a) + \alpha\left[r + \gamma \max_{a'} Q(s', a') - Q(s,a)\right]",
        "playground_id": "q_learning",
        "complexity": "O(|S|·|A|·E)",
        "default_params": {"alpha": 0.2, "gamma": 0.9, "epsilon": 0.25, "episodes": 40},
        "param_schema": [],
    },
    "sarsa": {
        "id": "sarsa",
        "name": "SARSA (GridWorld)",
        "category": "reinforcement_learning",
        "description": "On-policy TD control updating Q(s, a) using the actual next action a' chosen by the ε-greedy policy.",
        "formula": r"Q(s,a) \leftarrow Q(s,a) + \alpha\left[r + \gamma Q(s', a') - Q(s,a)\right]",
        "playground_id": "sarsa",
        "complexity": "O(|S|·|A|·E)",
        "default_params": {"alpha": 0.2, "gamma": 0.9, "epsilon": 0.25, "episodes": 40},
        "param_schema": [],
    },
}

CATEGORY_LABELS: Dict[str, str] = {
    "regression": "Regression",
    "classification": "Classification",
    "clustering": "Clustering",
    "dimensionality_reduction": "Dimensionality Reduction",
    "ensemble": "Ensemble",
    "neural_networks": "Neural Networks (PyTorch)",
    "reinforcement_learning": "Reinforcement Learning",
}


def list_algorithms(category: str | None = None) -> List[Dict[str, Any]]:
    items = list(ALGORITHM_REGISTRY.values())
    if category and category != "all":
        items = [a for a in items if a["category"] == category]
    return items
