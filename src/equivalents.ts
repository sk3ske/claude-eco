/**
 * Real-world equivalences. Every conversion is literal arithmetic — no metaphor.
 *
 * References (all sourced from publicly verifiable averages):
 *   Phone charge  : 18 Wh per full charge (typical 4500 mAh × 4 V)
 *   Shower water  : 100 mL/sec (low-flow showerhead, 6 L/min)
 *   Car driving   : 250 g CO₂e/km = 0.25 g/m (US average gasoline car, EPA 2024)
 *   LED bulb      : 10 W (typical household LED)
 *   Laptop        : 50 W (modern laptop in moderate use)
 *
 * Each metric picks the most viscerally meaningful unit at the current scale,
 * auto-scaling as the session grows.
 */

export interface Equivalence {
  /** Short label, e.g. "5% phone", "23ms shower", "1.2m driving" */
  label: string;
}

interface ScaleStep {
  /** Lower bound of input value at which this step kicks in */
  min: number;
  /** Format function: input value -> label */
  format: (v: number) => string;
}

function fmt(v: number, digits: number): string {
  // Use significant digits for small values, fixed for large
  if (v >= 100) return Math.round(v).toString();
  if (v >= 10) return v.toFixed(0);
  if (v >= 1) return v.toFixed(1);
  return v.toFixed(digits);
}

/* ---------- Energy → phone-centric scale ---------- */

const WH_PER_PHONE = 18;
const WH_PER_LAPTOP_MIN = 50 / 60; // 50 W laptop ≈ 0.833 Wh/min
const WH_PER_LED_MIN = 10 / 60; // 10 W bulb ≈ 0.167 Wh/min
const WH_PER_FRIDGE_DAY = 1000; // ~1 kWh/day for a modern fridge

const ENERGY_STEPS: ScaleStep[] = [
  // < 0.5 Wh: LED-minutes
  {
    min: 0,
    format: (wh) => `${fmt(wh / WH_PER_LED_MIN, 1)} min LED`,
  },
  // 0.5–5 Wh: laptop-minutes
  {
    min: 0.5,
    format: (wh) => `${fmt(wh / WH_PER_LAPTOP_MIN, 1)} min laptop`,
  },
  // 5–18 Wh: % phone
  {
    min: 5,
    format: (wh) => `${Math.round((wh / WH_PER_PHONE) * 100)}% phone`,
  },
  // 18–500 Wh: phone charges
  {
    min: 18,
    format: (wh) => `${fmt(wh / WH_PER_PHONE, 1)} phone charges`,
  },
  // 500+ Wh: fridge-hours
  {
    min: 500,
    format: (wh) => `${fmt((wh / WH_PER_FRIDGE_DAY) * 24, 1)} h fridge`,
  },
];

export function energyEquivalence(wh: number): Equivalence {
  const step = pickStep(ENERGY_STEPS, wh);
  return { label: step.format(wh) };
}

/* ---------- Water → shower-centric scale ---------- */

const ML_PER_SEC_SHOWER = 100;
const ML_PER_GLASS = 250;
const ML_PER_BOTTLE = 500;
const ML_PER_BATH = 80_000;

const WATER_STEPS: ScaleStep[] = [
  // < 100 mL: ms of shower
  {
    min: 0,
    format: (ml) => `${fmt((ml / ML_PER_SEC_SHOWER) * 1000, 0)} ms shower`,
  },
  // 100 mL – 1 L: sec of shower
  {
    min: 100,
    format: (ml) => `${fmt(ml / ML_PER_SEC_SHOWER, 1)} sec shower`,
  },
  // 1–10 L: glasses of water
  {
    min: 1000,
    format: (ml) => `${fmt(ml / ML_PER_GLASS, 0)} glasses`,
  },
  // 10+ L: baths
  {
    min: 10_000,
    format: (ml) => `${fmt(ml / ML_PER_BATH, 2)} baths`,
  },
];

export function waterEquivalence(ml: number): Equivalence {
  const step = pickStep(WATER_STEPS, ml);
  return { label: step.format(ml) };
}

/* ---------- Carbon → driving-centric scale ---------- */

const G_CO2_PER_M_DRIVING = 0.25;
const G_CO2_PER_KM = 250;
const G_CO2_PER_BEEF_BITE = 50; // ~50 g per bite of beef

const CARBON_STEPS: ScaleStep[] = [
  // < 250 g: meters of driving
  {
    min: 0,
    format: (g) => `${fmt(g / G_CO2_PER_M_DRIVING, 1)} m driving`,
  },
  // 250 g – 5 kg: km of driving
  {
    min: 250,
    format: (g) => `${fmt(g / G_CO2_PER_KM, 1)} km driving`,
  },
  // 5+ kg: bites of beef (becomes the more striking unit at scale)
  {
    min: 5000,
    format: (g) => `${fmt(g / G_CO2_PER_BEEF_BITE, 0)} bites of beef`,
  },
];

export function carbonEquivalence(g: number): Equivalence {
  const step = pickStep(CARBON_STEPS, g);
  return { label: step.format(g) };
}

/* ---------- helpers ---------- */

function pickStep(steps: ScaleStep[], v: number): ScaleStep {
  let chosen = steps[0];
  for (const s of steps) {
    if (v >= s.min) chosen = s;
    else break;
  }
  return chosen;
}
