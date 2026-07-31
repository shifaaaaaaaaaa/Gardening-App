import { lazy, Suspense } from 'react';
import { useAuth } from './AuthContext';

const AuthView = lazy(() => import('./AuthView'));

export default function AuthGate({ children }) {
  const {
    configured,
    configurationError,
    authError,
    finishPasswordRecovery,
    loading,
    passwordRecovery,
    session,
  } = useAuth();

  if (!configured) {
    return (
      <main className="auth-shell">
        <section className="auth-card glass">
          <h1>Connect Supabase</h1>
          <p>{configurationError}</p>
          <p>Update <code>frontend/.env.local</code>, then restart the development server.</p>
        </section>
      </main>
    );
  }
  if (loading) return <main className="auth-shell"><p>Restoring your session…</p></main>;
  if (authError) {
    return (
      <main className="auth-shell">
        <section className="auth-card glass">
          <h1>We couldn’t restore your session</h1>
          <p className="auth-error" role="alert">{authError}</p>
          <button className="primary" type="button" onClick={() => window.location.reload()}>Try again</button>
        </section>
      </main>
    );
  }
  if (!session) return <Suspense fallback={<p>Loading sign in…</p>}><AuthView /></Suspense>;
  if (passwordRecovery) {
    return (
      <Suspense fallback={<p>Loading password reset…</p>}>
        <AuthView initialMode="recovery" onPasswordUpdated={finishPasswordRecovery} />
      </Suspense>
    );
  }
  return children;
}
