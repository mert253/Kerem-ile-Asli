import { input } from '../core/input';
import { useGame } from '../core/store';
import { getTarget } from '../data/routes';
import { canReach, exchanges, useTransfer } from './carry';

let transferTimer: ReturnType<typeof setTimeout> | undefined;
export function cancelTransfer() {
  if (transferTimer !== undefined) { clearTimeout(transferTimer); transferTimer = undefined; }
  if (useTransfer.getState().current) useTransfer.setState({ current: null });
}
let watching = false;
function watchGame() {
  if (watching) return; watching = true;
  let last = useGame.getState();
  useGame.subscribe(next => {
    const prev = last; last = next;
    if (transferTimer !== undefined && (next.screen !== prev.screen || next.runId !== prev.runId || next.scene !== prev.scene || next.step !== prev.step || next.phase !== prev.phase)) cancelTransfer();
  });
}

export function interact() {
  watchGame();
  const state = useGame.getState();
  const target = getTarget(state);
  if (!target || state.phase !== 'explore' || useTransfer.getState().current) return false;
  const exchange = exchanges[target.id];
  if (!canReach(target.id, input.position, target.position)) return false;
  state.savePosition([...input.position]);
  if (exchange && !state.settings.reducedMotion) {
    const transfer = { ...exchange, id: target.id, target: target.position, start: performance.now(), duration: 720 };
    useTransfer.setState({ current: transfer });
    if (transferTimer !== undefined) clearTimeout(transferTimer);
    transferTimer = setTimeout(() => {
      transferTimer = undefined;
      if (useTransfer.getState().current !== transfer) return;
      const latest = useGame.getState();
      if (latest.screen === 'game' && latest.runId === state.runId && latest.scene === state.scene && latest.step === state.step) latest.complete(target.id);
      useTransfer.setState({ current: null });
    }, transfer.duration);
    return true;
  }
  return useGame.getState().complete(target.id);
}
