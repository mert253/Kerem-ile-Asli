export const input = {
  keys: new Set<string>(), yaw: 0, pitch: 0.13, jump: false,
  moveX: 0, moveY: 0, run: false, firstPerson: false,
  position: [0, 0, 34] as [number, number, number],
  nearest: '', distance: 0, reset: false, focusTarget: false,
};
export const clearInput = () => {
  input.keys.clear(); input.moveX = 0; input.moveY = 0; input.run = false; input.jump = false;
};
