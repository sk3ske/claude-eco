import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateCall } from '../dist/estimator.js';
import { renderForest } from '../dist/forest.js';
import { lookupModel } from '../dist/models.js';

test('estimator: opus typical turn ≈ 0.3 Wh', () => {
  const e = estimateCall({
    modelId: 'claude-opus-4-7',
    inputTokens: 1000,
    outputTokens: 500,
  });
  assert.ok(e.wh > 0.15 && e.wh < 0.6, `expected 0.15-0.6 Wh, got ${e.wh}`);
  assert.ok(e.mL > 0.2 && e.mL < 1.5, `expected 0.2-1.5 mL, got ${e.mL}`);
});

test('estimator: haiku is ~15x cheaper than opus', () => {
  const opus = estimateCall({ modelId: 'claude-opus-4-7', inputTokens: 1000, outputTokens: 500 });
  const haiku = estimateCall({ modelId: 'claude-haiku-4-5', inputTokens: 1000, outputTokens: 500 });
  const ratio = opus.wh / haiku.wh;
  assert.ok(ratio > 10 && ratio < 20, `expected 10-20x, got ${ratio}`);
});

test('estimator: gemini-class sanity check vs Google disclosure', () => {
  // Google disclosed ~0.24 Wh for median Gemini prompt (~1500 tok, ~150B active estimate)
  const e = estimateCall(
    { modelId: 'unknown-150b', inputTokens: 1200, outputTokens: 300 },
    { pjPerFlop: 1.0, pue: 1.15, mlPerWh: 0.5, gPerKwh: 200 }
  );
  // Default lookup gives 100B; just verify order of magnitude
  assert.ok(e.wh > 0.05 && e.wh < 0.5);
});

test('estimator: reasoning tokens count toward total', () => {
  const noReason = estimateCall({
    modelId: 'claude-opus-4-7',
    inputTokens: 1000,
    outputTokens: 500,
  });
  const withReason = estimateCall({
    modelId: 'claude-opus-4-7',
    inputTokens: 1000,
    outputTokens: 500,
    reasoningTokens: 30000,
  });
  assert.ok(withReason.wh > noReason.wh * 15);
});

test('forest: stages map correctly', () => {
  assert.equal(renderForest(0).stage, 0);
  assert.equal(renderForest(0.5).stage, 0);
  assert.equal(renderForest(1).stage, 1);
  assert.equal(renderForest(4.9).stage, 1);
  assert.equal(renderForest(5).stage, 2);
  assert.equal(renderForest(15).stage, 3);
  assert.equal(renderForest(40).stage, 4);
  assert.equal(renderForest(100).stage, 4);
  assert.equal(renderForest(40).warning, true);
  assert.equal(renderForest(0).warning, false);
});

test('models: fuzzy lookup tolerates variants', () => {
  assert.equal(lookupModel('claude-opus-4-7-20250901').display, 'opus-4.7');
  assert.equal(lookupModel('anthropic/claude-opus-4.6').display, 'opus-4.6');
  assert.equal(lookupModel('CLAUDE_HAIKU_4_5').display, 'haiku-4.5');
  assert.equal(lookupModel(undefined).display, 'unknown');
});
