// Basin footprints match PropModel: four metres at unit scale.
export const fountainBasins = [
  [-800, -445, 1.42], [-350, -318, 1], [620, 324, 1],
  [920, 574, 1], [50, -24, 1], [450, -244, 1],
].map(([x, z, scale]) => ({ x, z, radius: 4 * scale, w: 8 * scale, d: 8 * scale, h: 0.9, y: 0 }));
