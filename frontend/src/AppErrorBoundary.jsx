import { Component } from 'react';

// Last-resort UI protection. Feature-level errors should still be handled near
// the request that caused them, but an unexpected render failure must never
// strand a gardener on a blank page.
export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected application error', error, info);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="auth-shell">
          <section className="auth-card glass" role="alert">
            <h1>Let’s get you back to the garden</h1>
            <p>An unexpected screen error occurred. Your saved garden data is still safe.</p>
            <button className="primary" type="button" onClick={() => window.location.reload()}>
              Reload the app
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
