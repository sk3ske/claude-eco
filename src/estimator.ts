import { lookupModel } from './models.js';

export interface EstimateInput {
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  reasoningTokens?: number;
}

export interface EstimateOutput {
  wh: number;
  mL: number;
  gCO2e: number;
  totalTokens: number;
  modelDisplay: string;
}

export interface EstimatorConfig {
  pjPerFlop: number;
  pue: number;
  mlPerWh: number;
  gPerKwh: number;
}

export const DEFAULT_CONFIG: EstimatorConfig = {
  pjPerFlop: 1.0,
  pue: 1.15,
  mlPerWh: 1.5,
  gPerKwh: 200,
};

const J_PER_WH = 3600;

export function estimateCall(
  input: EstimateInput,
  config: EstimatorConfig = DEFAULT_CONFIG
): EstimateOutput {
  const model = lookupModel(input.modelId);
  const totalTokens =
    (input.inputTokens || 0) + (input.outputTokens || 0) + (input.reasoningTokens || 0);

  const nActive = model.activeParamsB * 1e9;
  const flops = 2 * nActive * totalTokens;
  const energyJ = flops * config.pjPerFlop * 1e-12 * config.pue;
  const wh = energyJ / J_PER_WH;
  const mL = wh * config.mlPerWh;
  const gCO2e = (wh * config.gPerKwh) / 1000;

  return { wh, mL, gCO2e, totalTokens, modelDisplay: model.display };
}
