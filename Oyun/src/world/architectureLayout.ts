// Dimensions shared by the rendered shells and character/camera collision.
export const tallEntryArch = { scaleX: 1.96, scaleY: 1.35, scaleZ: 1.35, wallHalfWidth: 1.9, headerBottom: 7.4, depth: 0.5 };
export const tallEntryHalfWidth = 0.87 * tallEntryArch.scaleX;
/** Underside of ArchModel's inner quadratic, evaluated in room metres. */
export function tallEntrySoffit(x: number) {
  const t = Math.sqrt(Math.max(0, 1 - Math.abs(x) / tallEntryHalfWidth));
  return tallEntryArch.scaleY * (2.1 + 1.6 * t - 0.4 * t * t);
}
/** Exact concave outline closes the wall above/alongside the pointed opening. */
export function tallEntryContour(): [number, number][] {
  const half = tallEntryArch.wallHalfWidth;
  const points: [number, number][] = [[-half, tallEntryArch.headerBottom], [-half, 0], [-tallEntryHalfWidth, 0]];
  for (let i=0; i<=96; i++) {
    const x = -tallEntryHalfWidth + i / 96 * tallEntryHalfWidth * 2;
    points.push([x, tallEntrySoffit(x)]);
  }
  points.push([tallEntryHalfWidth,0],[half,0],[half,tallEntryArch.headerBottom]);
  return points;
}
export function tallEntryCollision() {
  const parts: { x: number; y: number; w: number; h: number }[] = [];
  const jamb = tallEntryArch.wallHalfWidth - tallEntryHalfWidth;
  for (const side of [-1,1]) parts.push({ x: side*(tallEntryHalfWidth+jamb/2), y: tallEntryArch.headerBottom/2, w: jamb, h: tallEntryArch.headerBottom });
  for (let i=0; i<48; i++) {
    const left = -tallEntryHalfWidth + i/48*tallEntryHalfWidth*2;
    const right = -tallEntryHalfWidth + (i+1)/48*tallEntryHalfWidth*2;
    // Conservative collision stays within the visible arch border and cannot clip the head.
    const bottom = Math.min(tallEntrySoffit(left), tallEntrySoffit(right));
    parts.push({x:(left+right)/2, y:(bottom+tallEntryArch.headerBottom)/2,w:right-left,h:tallEntryArch.headerBottom-bottom});
  }
  return parts;
}

export const palaceCentralRoof = { x:0, y:8.5, z:-0.5, w:6, h:0.55, d:11 };
export const palaceCrownPlinth = { x:0, y:12.1, z:2, w:7.6, h:0.5, d:9 };
const drumBottom = palaceCentralRoof.y + palaceCentralRoof.h/2;
const drumTop = palaceCrownPlinth.y - palaceCrownPlinth.h/2;
export const palaceDrumSolids = [
  { x:-3.25, z:0.8, w:0.5, d:6.4 },
  { x:3.25, z:0.8, w:0.5, d:6.4 },
  { x:0, z:-2.2, w:7, d:0.5 },
].map(part => ({...part,y:drumBottom,h:drumTop-drumBottom}));
export const pavilionStructure = { roofY:6.2, roofHeight:0.6, soffitY:5.8, soffitHeight:0.2, columnHeight:5.7 };
