import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  energyEquivalence,
  waterEquivalence,
  carbonEquivalence,
} from '../dist/equivalents.js';

test('energy: tiny session shows LED-minutes', () => {
  const e = energyEquivalence(0.1);
  assert.match(e.label, /min LED/);
});

test('energy: medium session shows laptop-minutes', () => {
  const e = energyEquivalence(2);
  assert.match(e.label, /min laptop/);
});

test('energy: 10 Wh shows percent of phone', () => {
  const e = energyEquivalence(10);
  assert.match(e.label, /% phone/);
});

test('energy: 50 Wh shows phone charges', () => {
  const e = energyEquivalence(50);
  assert.match(e.label, /phone charges/);
});

test('water: small ml shows ms shower', () => {
  const w = waterEquivalence(5);
  assert.match(w.label, /ms shower/);
});

test('water: 200 ml shows sec shower', () => {
  const w = waterEquivalence(200);
  assert.match(w.label, /sec shower/);
});

test('carbon: small g shows m driving', () => {
  const c = carbonEquivalence(2);
  assert.match(c.label, /m driving/);
});

test('carbon: 500 g shows km driving', () => {
  const c = carbonEquivalence(500);
  assert.match(c.label, /km driving/);
});

test('arithmetic: 18 Wh ≈ 1 phone charge (within rounding)', () => {
  const e = energyEquivalence(18);
  // At exactly 18, we cross into "phone charges" tier showing "1.0"
  assert.ok(/1\.0|100%/.test(e.label));
});

test('arithmetic: 100 mL = 1 sec shower', () => {
  const w = waterEquivalence(100);
  assert.match(w.label, /1\.0 sec shower/);
});

test('arithmetic: 0.25 g = 1 m driving', () => {
  const c = carbonEquivalence(0.25);
  assert.match(c.label, /1\.0 m driving/);
});
