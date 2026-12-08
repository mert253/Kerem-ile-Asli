import { MathUtils } from 'three';

// Three minutes of daylight, then a short dusk, night and dawn.
export function nightAmount(elapsed: number) {
  const time = elapsed % 242;
  return MathUtils.smoothstep(time, 180, 198) * (1 - MathUtils.smoothstep(time, 224, 242));
}
