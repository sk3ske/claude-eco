/**
 * Claude Code statusline entry point.
 *
 * Reads a JSON payload on stdin (session_id, model, workspace, etc.) and emits
 * a single styled line on stdout. Must be fast (<300ms target).
 */
import { renderForest } from './forest.js';
import { loadState } from './state.js';
import { lookupModel } from './models.js';

interface StatuslineInput {
  session_id?: string;
  model?: { id?: string; display_name?: string } | string;
}

async function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf-8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
    setTimeout(() => resolve(data), 500);
  });
}

function fmtNum(n: number, unit: string, digits = 2): string {
  if (n < 0.01) return `<0.01 ${unit}`;
  return `${n.toFixed(digits)} ${unit}`;
}

const DIM = '\x1b[2m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

async function main(): Promise<void> {
  const stdin = await readStdin();
  let input: StatuslineInput = {};
  try {
    input = JSON.parse(stdin || '{}');
  } catch {
    /* tolerate missing/bad input */
  }

  const sessionId = input.session_id || 'unknown';
  const state = loadState(sessionId);

  const forest = renderForest(state.totalWh);

  const modelRaw =
    typeof input.model === 'string' ? input.model : input.model?.id || state.lastModel;
  const modelDisplay = lookupModel(modelRaw).display;

  const numbers = [
    fmtNum(state.totalWh, 'Wh'),
    fmtNum(state.totalMl, 'mL'),
    fmtNum(state.totalGCO2e, 'g'),
  ].join(' · ');

  const warn = forest.warning ? `${RED} ⚠${RESET}` : '';
  const line = `${forest.bar}  ${numbers}${warn}  ${DIM}│ ${modelDisplay}${RESET}`;

  process.stdout.write(line);
}

main().catch(() => {
  process.stdout.write('🌳🌳🌳🌳🌳  claude-eco');
});
