/**
 * Claude Code hook entry point.
 *
 * Triggered on Stop / SubagentStop / SessionEnd. Receives a JSON payload on
 * stdin including session_id and transcript_path. We tail the transcript JSONL
 * and accumulate any unseen assistant-message usage into the session state file.
 *
 * Idempotent: tracks seen message IDs to avoid double-counting on resume.
 */
import { readFileSync } from 'node:fs';
import { estimateCall } from './estimator.js';
import { loadState, saveState } from './state.js';

interface HookInput {
  session_id: string;
  transcript_path?: string;
  hook_event_name?: string;
}

interface UsageBlock {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

interface TranscriptLine {
  type?: string;
  uuid?: string;
  message?: {
    id?: string;
    model?: string;
    usage?: UsageBlock;
    content?: unknown;
  };
}

async function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf-8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
    // Fallback if no stdin within 2s
    setTimeout(() => resolve(data), 2000);
  });
}

function readTranscript(path: string): TranscriptLine[] {
  try {
    const raw = readFileSync(path, 'utf-8');
    return raw
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => {
        try {
          return JSON.parse(l) as TranscriptLine;
        } catch {
          return {};
        }
      });
  } catch {
    return [];
  }
}

async function main(): Promise<void> {
  const stdin = await readStdin();
  let input: HookInput;
  try {
    input = JSON.parse(stdin);
  } catch {
    process.exit(0);
  }
  if (!input.session_id || !input.transcript_path) process.exit(0);

  const state = loadState(input.session_id);
  const seen = new Set(state.seenMessageIds);
  const lines = readTranscript(input.transcript_path);

  for (const line of lines) {
    const msg = line.message;
    if (!msg || !msg.usage) continue;
    const id = msg.id || line.uuid;
    if (!id || seen.has(id)) continue;

    const usage = msg.usage;
    const inputTokens =
      (usage.input_tokens || 0) +
      (usage.cache_read_input_tokens || 0) +
      (usage.cache_creation_input_tokens || 0);
    const outputTokens = usage.output_tokens || 0;

    if (inputTokens === 0 && outputTokens === 0) continue;

    const est = estimateCall({
      modelId: msg.model || state.lastModel || '',
      inputTokens,
      outputTokens,
    });

    state.turns += 1;
    state.totalInputTokens += inputTokens;
    state.totalOutputTokens += outputTokens;
    state.totalWh += est.wh;
    state.totalMl += est.mL;
    state.totalGCO2e += est.gCO2e;
    if (msg.model) state.lastModel = msg.model;
    seen.add(id);
  }

  state.seenMessageIds = Array.from(seen).slice(-500); // bound growth
  saveState(state);

  // Hooks should output JSON or exit 0; emit empty success.
  process.stdout.write(JSON.stringify({ continue: true }));
}

main().catch(() => process.exit(0));
