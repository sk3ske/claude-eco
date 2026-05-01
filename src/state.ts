import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export interface SessionState {
  schemaVersion: 1;
  sessionId: string;
  startedAt: string;
  updatedAt: string;
  turns: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalReasoningTokens: number;
  totalWh: number;
  totalMl: number;
  totalGCO2e: number;
  lastModel: string;
  seenMessageIds: string[];
}

const ROOT = join(homedir(), '.claude-eco');
const SESSIONS_DIR = join(ROOT, 'sessions');

function ensureDir(): void {
  if (!existsSync(SESSIONS_DIR)) mkdirSync(SESSIONS_DIR, { recursive: true });
}

export function statePath(sessionId: string): string {
  return join(SESSIONS_DIR, `${sessionId}.json`);
}

export function loadState(sessionId: string): SessionState {
  ensureDir();
  const path = statePath(sessionId);
  if (!existsSync(path)) return newState(sessionId);
  try {
    const raw = readFileSync(path, 'utf-8');
    const parsed = JSON.parse(raw) as SessionState;
    if (parsed.schemaVersion !== 1) return newState(sessionId);
    return parsed;
  } catch {
    return newState(sessionId);
  }
}

export function saveState(state: SessionState): void {
  ensureDir();
  state.updatedAt = new Date().toISOString();
  const path = statePath(state.sessionId);
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf-8');
  renameSync(tmp, path);
}

export function newState(sessionId: string): SessionState {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    sessionId,
    startedAt: now,
    updatedAt: now,
    turns: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalReasoningTokens: 0,
    totalWh: 0,
    totalMl: 0,
    totalGCO2e: 0,
    lastModel: '',
    seenMessageIds: [],
  };
}
