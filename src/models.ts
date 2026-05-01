/**
 * Active-parameter estimates per token for known model families.
 *
 * These are best public estimates as of 2026-05. Frontier labs do not publish
 * architecture details for closed-source models — these are derived from:
 *   - SemiAnalysis leaks (GPT-4 ≈ 1.8T total / 280B active MoE)
 *   - Anthropic public statements about dense / hybrid architectures
 *   - Scaling-law extrapolation from publicly known compute budgets
 *   - Cross-checks against Google's published Gemini per-prompt energy (2025-04)
 *
 * If you have better numbers, open a PR. Defaults are conservative-central.
 */
export interface ModelInfo {
  /** Active parameters per token (in billions) */
  activeParamsB: number;
  /** Display name */
  display: string;
  /** Family for grouping */
  family: 'claude' | 'gpt' | 'gemini' | 'llama' | 'other';
}

export const MODELS: Record<string, ModelInfo> = {
  // Anthropic Claude 4.x
  'claude-opus-4-7': { activeParamsB: 300, display: 'opus-4.7', family: 'claude' },
  'claude-opus-4-6': { activeParamsB: 300, display: 'opus-4.6', family: 'claude' },
  'claude-opus-4-5': { activeParamsB: 280, display: 'opus-4.5', family: 'claude' },
  'claude-sonnet-4-6': { activeParamsB: 70, display: 'sonnet-4.6', family: 'claude' },
  'claude-sonnet-4-5': { activeParamsB: 70, display: 'sonnet-4.5', family: 'claude' },
  'claude-sonnet-4': { activeParamsB: 70, display: 'sonnet-4', family: 'claude' },
  'claude-haiku-4-5': { activeParamsB: 20, display: 'haiku-4.5', family: 'claude' },

  // OpenAI GPT-5.x
  'gpt-5-4': { activeParamsB: 250, display: 'gpt-5.4', family: 'gpt' },
  'gpt-5-3-codex': { activeParamsB: 250, display: 'gpt-5.3-codex', family: 'gpt' },
  'gpt-5-2-codex': { activeParamsB: 250, display: 'gpt-5.2-codex', family: 'gpt' },
  'gpt-5-2': { activeParamsB: 250, display: 'gpt-5.2', family: 'gpt' },
  'gpt-5-4-mini': { activeParamsB: 30, display: 'gpt-5.4-mini', family: 'gpt' },
  'gpt-5-mini': { activeParamsB: 30, display: 'gpt-5-mini', family: 'gpt' },
  'gpt-4-1': { activeParamsB: 80, display: 'gpt-4.1', family: 'gpt' },
};

const DEFAULT_ACTIVE_B = 100;

/**
 * Look up a model by Claude Code / API model ID. Tolerates dotted, dashed,
 * underscored, and prefixed (`claude-`, `anthropic/`) variants.
 */
export function lookupModel(rawId: string | undefined): ModelInfo {
  if (!rawId) {
    return { activeParamsB: DEFAULT_ACTIVE_B, display: 'unknown', family: 'other' };
  }
  const normalized = rawId
    .toLowerCase()
    .replace(/^anthropic\//, '')
    .replace(/^openai\//, '')
    .replace(/[._]/g, '-')
    .replace(/-(\d{8})$/, '')
    .replace(/-latest$/, '');

  if (MODELS[normalized]) return MODELS[normalized];

  let best: ModelInfo | undefined;
  let bestLen = 0;
  for (const [key, info] of Object.entries(MODELS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      if (key.length > bestLen) {
        bestLen = key.length;
        best = info;
      }
    }
  }
  if (best) return best;

  return { activeParamsB: DEFAULT_ACTIVE_B, display: rawId, family: 'other' };
}
