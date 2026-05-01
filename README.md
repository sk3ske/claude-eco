# 🌳 claude-eco

> Watch your forest die as you burn through tokens.

An environmental-impact statusline for [Claude Code](https://www.anthropic.com/claude-code). Every turn, it tallies the energy, water, and carbon your session has used — and renders it as a slowly dying forest at the bottom of your terminal.

```
🌳🌳🌳🌳🌳  0.20 Wh · 0.30 mL · 0.04 g  │ opus-4.7      ← fresh session
🌳🌳🌳🌿🌿  1.53 Wh · 2.30 mL · 0.31 g  │ opus-4.7      ← few turns in
🌳🌿🥀🥀🌿  10.7 Wh · 16.1 mL · 2.15 g  │ opus-4.7      ← getting warm
🌲🥀🥀💀🥀  28.0 Wh · 42.0 mL · 5.60 g  │ opus-4.7      ← bad
💀💀💀💀💀  87.4 Wh · 131  mL · 17.5 g ⚠ │ opus-4.7      ← what have you done
```

## Why

LLM calls have real environmental costs, but they're invisible while you work. A single Opus turn with extended thinking can use as much energy as running your laptop for several minutes. A normal Haiku call uses ~15× less. **You can't change what you can't see.**

`claude-eco` makes it ambient. The statusline is always there, the forest is always dying a little, and you start to notice when you're being wasteful.

## Install

```bash
npm install -g claude-eco
```

Then add this to `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "claude-eco-statusline"
  },
  "hooks": {
    "Stop": [
      {
        "matcher": "",
        "hooks": [{ "type": "command", "command": "claude-eco-hook" }]
      }
    ]
  }
}
```

Restart Claude Code. The forest appears.

## How it works

### Per-turn measurement

After every assistant turn, the `Stop` hook fires. `claude-eco-hook`:

1. Reads the session transcript JSONL
2. Extracts token usage from any messages it hasn't seen yet (idempotent — safe across resumes)
3. Looks up the model's active parameter count
4. Estimates energy/water/carbon and accumulates into `~/.claude-eco/sessions/<session_id>.json`

### Estimation

For each call:

```
FLOPs       = 2 × N_active_params × (input + output + reasoning tokens)
Energy (Wh) = FLOPs × 1 pJ/FLOP × 1.15 PUE / 3600
Water  (mL) = Energy(Wh) × 1.5 mL/Wh
Carbon (g)  = Energy(Wh) × 200 gCO₂e/kWh / 1000
```

Defaults assume:
- **1 pJ/FLOP** effective (H100/B200-class hardware at realistic ~30% inference utilization)
- **PUE 1.15** (good hyperscale datacenter)
- **1.5 mL/Wh** combined direct (cooling) + indirect (electricity generation) water
- **200 gCO₂e/kWh** hourly-real-matched grid (not annual-matched marketing numbers)

### Active parameter estimates

Frontier labs don't publish architecture details. Best public estimates as of 2026-05:

| Model                     | Active params/token |
| ------------------------- | ------------------- |
| Claude Opus 4.6 / 4.7     | ~300 B              |
| Claude Sonnet 4.5 / 4.6   | ~70 B               |
| Claude Haiku 4.5          | ~20 B               |
| GPT-5.x (full)            | ~250 B              |
| GPT-5.x mini              | ~30 B               |
| GPT-4.1                   | ~80 B               |

If you have better numbers, [open a PR](https://github.com/sk3ske/claude-eco/pulls).

## Uncertainty

These numbers are **order-of-magnitude estimates**. The biggest sources of variance:

1. **Output length** (10–100×) — including hidden reasoning tokens
2. **Active parameter count** (~3×) — architectures aren't public
3. **Hardware generation** (~2×) — H100 vs B200 vs TPU
4. **Datacenter location** (water 10×, carbon 5×) — Phoenix in July ≠ Dublin in January

Sanity-check: against Google's published Gemini disclosure (April 2025, ~0.24 Wh per median prompt), this estimator predicts within ±20%.

## Forest stages

| Cumulative session energy | Forest               |
| ------------------------- | -------------------- |
| 0–1 Wh                    | 🌳🌳🌳🌳🌳            |
| 1–5 Wh                    | 🌳🌳🌳🌿🌿            |
| 5–15 Wh                   | 🌳🌿🥀🥀🌿            |
| 15–40 Wh                  | 🌲🥀🥀💀🥀            |
| 40+ Wh                    | 💀💀💀💀💀 ⚠         |

Resets every new Claude Code session.

## Programmatic API

`claude-eco` also ships as a library:

```ts
import { estimateCall } from 'claude-eco';

const e = estimateCall({
  modelId: 'claude-opus-4-7',
  inputTokens: 1200,
  outputTokens: 600,
  reasoningTokens: 5000,
});

console.log(e); // { wh, mL, gCO2e, totalTokens, modelDisplay }
```

## License

MIT
