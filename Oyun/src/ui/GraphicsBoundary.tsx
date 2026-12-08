import { Component, Fragment, type ReactNode } from 'react';
import { useGame } from '../core/store';
import { clearInput, input } from '../core/input';

export class GraphicsBoundary extends Component<{ children: ReactNode; allowOverlay?: boolean }, { failed: boolean; revision: number }> {
  state = { failed: false, revision: 0 };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { clearInput(); document.exitPointerLock?.(); }
  render() {
    if (this.state.failed) return <section role="alert" className={`fixed inset-0 ${this.props.allowOverlay ? 'z-[15]' : 'z-[110]'} grid place-content-center gap-4 bg-[#18231d] p-6 text-center text-[#f4e9d3]`}>
      <h2 className="text-2xl">3B dünya açılamadı</h2>
      <p className="max-w-sm text-sm leading-6">Son kaydın silinmedi. Daha hafif grafiklerle yeniden deneyebilir veya ana menüye dönebilirsin.</p>
      <button className="min-h-11 rounded bg-[#d5af61] px-5 text-sm font-bold text-[#261d12] focus-visible:ring-2" onClick={() => {
        useGame.getState().configure({ quality: 'Düşük' });
        input.reset = true;
        this.setState(({ revision }) => ({ failed: false, revision: revision + 1 }));
      }}>Düşük grafikle yeniden aç</button>
      <button className="min-h-11 rounded border border-[#b69d73] px-5 text-sm focus-visible:ring-2" onClick={() => useGame.getState().setScreen('menu')}>Ana menüye dön</button>
    </section>;
    return <Fragment key={this.state.revision}>{this.props.children}</Fragment>;
  }
}
