import { Component, type ReactNode } from 'react';

/** Last resort: if the app crashes, offer a reload instead of a blank page. */
export class CrashScreen extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <p className="font-display text-2xl font-bold">Something went wrong</p>
          <p className="mt-2 text-sm text-ivory/70">Your game is saved.</p>
          <button className="btn-brass mt-5 h-12 px-8 text-base" onClick={() => location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
}
