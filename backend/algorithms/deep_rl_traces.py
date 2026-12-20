from __future__ import annotations

import math
from typing import Any, Dict, List, Tuple

import numpy as np
import torch
import torch.nn as nn
from sklearn.datasets import make_circles, make_moons


def _round(v: float, nd: int = 4) -> float:
    f = float(v)
    if math.isnan(f) or math.isinf(f):
        return 0.0
    return round(f, nd)


class _ConfigurableMLP(nn.Module):
    def __init__(self, in_dim: int, hidden_layers: List[int], activation: str) -> None:
        super().__init__()
        act_map = {
            "tanh": nn.Tanh,
            "relu": nn.ReLU,
            "sigmoid": nn.Sigmoid,
        }
        act_cls = act_map.get(activation, nn.Tanh)
        layers: List[nn.Module] = []
        prev = in_dim
        self.linear_indices: List[int] = []
        for h in hidden_layers:
            self.linear_indices.append(len(layers))
            layers.append(nn.Linear(prev, h))
            layers.append(act_cls())
            prev = h
        self.linear_indices.append(len(layers))
        layers.append(nn.Linear(prev, 1))
        self.net = nn.Sequential(*layers)

    def forward_with_activations(self, x: torch.Tensor) -> Tuple[torch.Tensor, List[List[float]]]:
        acts: List[List[float]] = [
            [_round(v, 3) for v in x.mean(dim=0).detach().cpu().numpy().tolist()]
        ]
        cur = x
        for layer in self.net:
            cur = layer(cur)
            if isinstance(layer, (nn.Tanh, nn.ReLU, nn.Sigmoid)):
                acts.append([_round(v, 3) for v in cur.mean(dim=0).detach().cpu().numpy().tolist()])
        prob_mean = float(torch.sigmoid(cur).mean().item())
        acts.append([_round(prob_mean, 3)])
        return cur, acts

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)


def trace_pytorch_mlp(
    dataset: str = "moons",  # moons | circles | xor
    hidden_layers: List[int] | None = None,
    activation: str = "tanh",
    learning_rate: float = 0.08,
    epochs: int = 45,
    seed: int = 42,
) -> Dict[str, Any]:
    torch.manual_seed(seed)
    np.random.seed(seed)

    if not hidden_layers:
        hidden_layers = [6, 4]
    hidden_layers = [int(max(2, min(8, h))) for h in hidden_layers[:3]]
    epochs = int(max(10, min(100, epochs)))
    lr = float(max(0.005, min(0.5, learning_rate)))
    activation = activation if activation in {"tanh", "relu", "sigmoid"} else "tanh"

    if dataset == "circles":
        X_np, y_np = make_circles(n_samples=160, noise=0.1, factor=0.45, random_state=seed)
    elif dataset == "xor":
        rng = np.random.default_rng(seed)
        X_np = rng.uniform(-1.5, 1.5, size=(160, 2))
        y_np = ((X_np[:, 0] * X_np[:, 1]) > 0).astype(int)
    else:
        X_np, y_np = make_moons(n_samples=160, noise=0.14, random_state=seed)

    # Normalize features to zero mean / unit std for crisp training
    X_np = (X_np - X_np.mean(axis=0)) / (X_np.std(axis=0) + 1e-6)
    X_t = torch.tensor(X_np, dtype=torch.float32)
    y_t = torch.tensor(y_np, dtype=torch.float32).unsqueeze(1)

    model = _ConfigurableMLP(2, hidden_layers, activation)
    criterion = nn.BCEWithLogitsLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=lr)

    # Contour grid for decision boundary heatmap
    g_res = 18
    x_min, x_max = float(X_np[:, 0].min() - 0.5), float(X_np[:, 0].max() + 0.5)
    y_min, y_max = float(X_np[:, 1].min() - 0.5), float(X_np[:, 1].max() + 0.5)
    gx = np.linspace(x_min, x_max, g_res)
    gy = np.linspace(y_min, y_max, g_res)
    xx, yy = np.meshgrid(gx, gy)
    grid_t = torch.tensor(np.c_[xx.ravel(), yy.ravel()], dtype=torch.float32)

    steps: List[Dict[str, Any]] = []
    architecture = [2, *hidden_layers, 1]

    for epoch in range(epochs):
        optimizer.zero_grad()
        logits, activations = model.forward_with_activations(X_t)
        loss = criterion(logits, y_t)
        loss.backward()

        grad_norms: List[float] = []
        weights: List[List[List[float]]] = []
        for idx in model.linear_indices:
            lin = model.net[idx]
            w_arr = lin.weight.detach().cpu().numpy()
            weights.append([[_round(val, 3) for val in row] for row in w_arr.tolist()])
            gn = float(lin.weight.grad.norm().item()) if lin.weight.grad is not None else 0.0
            grad_norms.append(_round(gn, 4))

        with torch.no_grad():
            probs = torch.sigmoid(logits).squeeze(1).cpu().numpy()
            preds = (probs >= 0.5).astype(int)
            acc = float(np.mean(preds == y_np))
            grid_probs = torch.sigmoid(model(grid_t)).reshape(g_res, g_res).cpu().numpy()

        steps.append(
            {
                "step": epoch,
                "label": f"Epoch {epoch}",
                "loss": _round(float(loss.item()), 4),
                "accuracy": _round(acc, 4),
                "weights": weights,
                "activations": activations,
                "grad_norms": grad_norms,
                "boundary_z": [[_round(v, 3) for v in row] for row in grid_probs.tolist()],
            }
        )

        optimizer.step()

    return {
        "algorithm": "mlp",
        "title": f"PyTorch MLP · {'-'.join(map(str, architecture))} ({activation.upper()})",
        "params": {
            "dataset": dataset,
            "architecture": architecture,
            "activation": activation,
            "learning_rate": lr,
            "epochs": epochs,
        },
        "data": {
            "x1": [_round(v, 3) for v in X_np[:, 0]],
            "x2": [_round(v, 3) for v in X_np[:, 1]],
            "y": [int(v) for v in y_np],
            "grid_x": [_round(v, 3) for v in gx],
            "grid_y": [_round(v, 3) for v in gy],
        },
        "steps": steps,
    }


ACTIONS = [(-1, 0), (1, 0), (0, -1), (0, 1)]  # Up, Down, Left, Right
ACTION_NAMES = ["UP", "DOWN", "LEFT", "RIGHT"]


def trace_gridworld_rl(
    algorithm: str = "q_learning",  # q_learning | sarsa
    alpha: float = 0.25,
    gamma: float = 0.9,
    epsilon: float = 0.25,
    episodes: int = 35,
    seed: int = 42,
) -> Dict[str, Any]:
    algorithm = "sarsa" if algorithm == "sarsa" else "q_learning"
    alpha = float(max(0.05, min(1.0, alpha)))
    gamma = float(max(0.1, min(0.99, gamma)))
    epsilon = float(max(0.0, min(0.8, epsilon)))
    episodes = int(max(10, min(80, episodes)))

    rng = np.random.default_rng(seed)
    rows, cols = 5, 5
    start = (0, 0)
    goal = (4, 4)
    hazard = (1, 3)
    walls = {(1, 1), (2, 3), (3, 1)}

    Q = np.zeros((rows, cols, 4), dtype=float)

    def step_env(state: Tuple[int, int], action: int) -> Tuple[Tuple[int, int], float, bool]:
        dr, dc = ACTIONS[action]
        nr, nc = state[0] + dr, state[1] + dc
        if nr < 0 or nr >= rows or nc < 0 or nc >= cols or (nr, nc) in walls:
            return state, -0.5, False
        nxt = (nr, nc)
        if nxt == goal:
            return nxt, 10.0, True
        if nxt == hazard:
            return nxt, -10.0, True
        return nxt, -0.1, False

    def choose_action(state: Tuple[int, int]) -> int:
        if rng.random() < epsilon:
            return int(rng.integers(0, 4))
        vals = Q[state[0], state[1]]
        max_v = np.max(vals)
        ties = np.flatnonzero(np.isclose(vals, max_v))
        return int(rng.choice(ties))

    episode_rewards: List[float] = []
    steps: List[Dict[str, Any]] = []

    # Record a balanced trace of key episodes (early, middle, and final episodes) so UI playback stays crisp (~40-60 frames)
    record_episodes = set([0, 1, 2, episodes // 3, episodes // 2, (2 * episodes) // 3, episodes - 2, episodes - 1])

    for ep in range(episodes):
        state = start
        action = choose_action(state)
        total_reward = 0.0

        for t in range(35):
            nxt, reward, done = step_env(state, action)
            total_reward += reward
            old_q = float(Q[state[0], state[1], action])

            if done:
                td_target = reward
                next_action = 0
            elif algorithm == "q_learning":
                td_target = reward + gamma * float(np.max(Q[nxt[0], nxt[1]]))
                next_action = choose_action(nxt)
            else:  # SARSA
                next_action = choose_action(nxt)
                td_target = reward + gamma * float(Q[nxt[0], nxt[1], next_action])

            td_error = td_target - old_q
            Q[state[0], state[1], action] = old_q + alpha * td_error

            if ep in record_episodes and len(steps) < 90:
                q_max = np.max(Q, axis=2)
                policy = np.argmax(Q, axis=2)
                steps.append(
                    {
                        "step": len(steps),
                        "label": f"Ep {ep + 1} · t={t}",
                        "episode": ep + 1,
                        "agent": [nxt[0], nxt[1]],
                        "prev_agent": [state[0], state[1]],
                        "action": ACTION_NAMES[action],
                        "reward": _round(reward, 2),
                        "episode_reward_so_far": _round(total_reward, 2),
                        "old_q": _round(old_q, 3),
                        "new_q": _round(float(Q[state[0], state[1], action]), 3),
                        "td_target": _round(td_target, 3),
                        "td_error": _round(td_error, 3),
                        "q_max": [[_round(v, 2) for v in row] for row in q_max.tolist()],
                        "policy": [[int(v) for v in row] for row in policy.tolist()],
                        "done": done,
                    }
                )

            state = nxt
            action = next_action
            if done:
                break

        episode_rewards.append(_round(total_reward, 2))

    return {
        "algorithm": algorithm,
        "title": f"GridWorld · {'Q-Learning (Off-Policy)' if algorithm == 'q_learning' else 'SARSA (On-Policy)'}",
        "params": {
            "alpha": alpha,
            "gamma": gamma,
            "epsilon": epsilon,
            "episodes": episodes,
        },
        "env": {
            "rows": rows,
            "cols": cols,
            "start": list(start),
            "goal": list(goal),
            "hazard": list(hazard),
            "walls": [list(w) for w in sorted(walls)],
        },
        "episode_rewards": episode_rewards,
        "steps": steps,
    }
