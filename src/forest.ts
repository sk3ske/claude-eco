export interface ForestRender {
  bar: string;
  stage: 0 | 1 | 2 | 3 | 4;
  warning: boolean;
}

const STAGES: { threshold: number; bar: string }[] = [
  { threshold: 0, bar: '🌳🌳🌳🌳🌳' },
  { threshold: 1, bar: '🌳🌳🌳🌿🌿' },
  { threshold: 5, bar: '🌳🌿🥀🥀🌿' },
  { threshold: 15, bar: '🌲🥀🥀💀🥀' },
  { threshold: 40, bar: '💀💀💀💀💀' },
];

export function renderForest(cumulativeWh: number): ForestRender {
  let stageIndex = 0;
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (cumulativeWh >= STAGES[i].threshold) {
      stageIndex = i;
      break;
    }
  }
  return {
    bar: STAGES[stageIndex].bar,
    stage: stageIndex as 0 | 1 | 2 | 3 | 4,
    warning: stageIndex === 4,
  };
}
