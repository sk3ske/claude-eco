# 🔋 claude-eco

> Real-world environmental cost of every Claude Code session, rendered as honest arithmetic.

A statusline plugin for [Claude Code](https://www.anthropic.com/claude-code). After every turn, it tallies the energy, water, and carbon your session has used — and converts each one into a visceral real-world equivalent that scales with the session.

```
🔋 1.7 min LED       💧 4.3 ms shower   🚗 0.2 m driving    │ opus-4.7   ← one turn in
🔋 2.8 min laptop    💧 34 ms shower    🚗 1.8 m driving    │ opus-4.7   ← few turns in
🔋 64% phone         💧 173 ms shower   🚗 9.2 m driving    │ opus-4.7   ← + heavy reasoning
🔋 2.9 phone charges 💧 791 ms shower   🚗 42 m driving     │ opus-4.7   ← binge session
```

Every conversion is **literal arithmetic from a published reference value**. No metaphors, no fudge factors — just dimensional analysis you can sanity-check.

## Why

LLM calls have real environmental costs, but they're invisible while you work. A single Opus turn with extended thinking can use as much energy as running your laptop for several minutes. A normal Haiku call uses ~15× less. **You can't change what you can't see.**

`claude-eco` makes it ambient. The statusline is always there, the numbers always advance, and you start to notice when you're being wasteful.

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

Restart Claude Code.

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
- **1 pJ/FLOP** effective (H100/B200-class hardware at ~30% inference utilization)
- **PUE 1.15** (good hyperscale datacenter)
- **1.5 mL/Wh** combined direct (cooling) + indirect (electricity generation) water
- **200 gCO₂e/kWh** hourly-real-matched grid

### Real-world equivalences

Each metric maps to a sourced reference value, then auto-scales unit as the session grows:

| Metric | Reference | Scale steps |
| ------ | --------- | ----------- |
| **Energy (Wh)** | 10 W LED, 50 W laptop, 18 Wh phone, 1 kWh/day fridge | min LED → min laptop → % phone → phone charges → fridge-hours |
| **Water (mL)** | 100 mL/sec shower (low-flow 6 L/min) | ms shower → sec shower → glasses → baths |
| **Carbon (g)** | 250 g CO₂e/km (US average gasoline car, EPA 2024) | m driving → km driving → bites of beef |

Worked example: at 18 Wh cumulative, the energy line shows `1.0 phone charges` because 18 / 18 = 1. At 100 mL water, the water line shows `1.0 sec shower` because 100 / 100 = 1. There's no model behind these numbers — just division.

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

The **equivalences themselves** have no extra uncertainty beyond the underlying numbers — they're just unit conversions.

## Programmatic API

`claude-eco` also ships as a library:

```ts
import { estimateCall, energyEquivalence, waterEquivalence, carbonEquivalence } from 'claude-eco';

const e = estimateCall({
  modelId: 'claude-opus-4-7',
  inputTokens: 1200,
  outputTokens: 600,
  reasoningTokens: 5000,
});

console.log(e); // { wh, mL, gCO2e, totalTokens, modelDisplay }
console.log(energyEquivalence(e.wh).label);  // e.g. "12 min LED"
console.log(waterEquivalence(e.mL).label);   // e.g. "27 ms shower"
console.log(carbonEquivalence(e.gCO2e).label); // e.g. "1.4 m driving"
```

## License

MIT
