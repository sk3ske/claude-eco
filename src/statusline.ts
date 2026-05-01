/**
 * Claude Code statusline entry point.
 *
 * Reads a JSON payload on stdin (session_id, model, workspace, etc.) and emits
 * a single styled line on stdout. Must be fast (<300ms target).
 */
import { loadState } from './state.js';
import { lookupModel } from './models.js';
import { energyEquivalence, waterEquivalence, carbonEquivalence } from './equivalents.js';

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

const DIM = '\x1b[2m';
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

  const modelRaw =
    typeof input.model === 'string' ? input.model : input.model?.id || state.lastModel;
  const modelDisplay = lookupModel(modelRaw).display;

  const energy = energyEquivalence(state.totalWh);
  const water = waterEquivalence(state.totalMl);
  const carbon = carbonEquivalence(state.totalGCO2e);

  const equivalents = `🔋 ${energy.label}  💧 ${water.label}  🚗 ${carbon.label}`;
  const line = `${equivalents}  ${DIM}│ ${modelDisplay}${RESET}`;

  process.stdout.write(line);
}

main().catch(() => {
  process.stdout.write('🔋 0 min LED  💧 0 ms shower  🚗 0 m driving');
});
