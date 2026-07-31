import { useState } from 'react';
import Logo from './Logo';
import { supabase } from './supabase';

export default function AuthView({ initialMode = 'signin', onPasswordUpdated }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function resendConfirmation() {
    if (!email.trim()) {
      setError('Enter your email address above first.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
        },
      });
      if (resendError) setError(resendError.message);
      else setMessage('Confirmation email requested. Check your inbox and spam folder.');
    } catch {
      setError('Could not request another confirmation email. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
        });
        if (resetError) setError(resetError.message);
        else setMessage('Check your email for a secure password-reset link.');
        return;
      }

      if (mode === 'recovery') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) setError(updateError.message);
        else {
          setMessage('Your password has been updated.');
          onPasswordUpdated?.();
        }
        return;
      }

      const result = mode === 'signup'
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

      setPassword('');
      if (result.error) setError(result.error.message);
      else if (mode === 'signup' && !result.data.session) {
        setMessage('Check your email to confirm your account, then sign in.');
      }
    } catch {
      setError('Could not reach the authentication service. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const heading = mode === 'signup'
    ? 'Create your garden account'
    : mode === 'forgot'
      ? 'Reset your password'
      : mode === 'recovery'
        ? 'Choose a new password'
        : 'Welcome back';

  const submitLabel = mode === 'signup'
    ? 'Create account'
    : mode === 'forgot'
      ? 'Send reset link'
      : mode === 'recovery'
        ? 'Update password'
        : 'Sign in';

  return (
    <main className="auth-shell">
      <section className="auth-card glass">
        <Logo />
        <h1>{heading}</h1>
        <p>
          {mode === 'forgot'
            ? 'We’ll email you a secure link to choose a new password.'
            : mode === 'recovery'
              ? 'Use at least eight characters for your new password.'
              : 'Your gardens, seasons, journal, and plans will stay private to your account.'}
        </p>
        <form onSubmit={submit}>
          {mode !== 'recovery' && (
            <label>
              Email
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
          )}
          {mode !== 'forgot' && (
            <label>
              {mode === 'recovery' ? 'New password' : 'Password'}
              <input
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                minLength="8"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
          )}
          {mode === 'recovery' && (
            <label>
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                minLength="8"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </label>
          )}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-message" role="status">{message}</p>}
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : submitLabel}
          </button>
        </form>
        {mode === 'signin' && (
          <>
            <button className="auth-switch" type="button" onClick={() => setMode('forgot')}>Forgot your password?</button>
            <button className="auth-switch" type="button" onClick={resendConfirmation} disabled={busy}>
              Didn’t get a confirmation email? Resend
            </button>
            <button className="auth-switch" type="button" onClick={() => setMode('signup')}>New gardener? Create an account</button>
          </>
        )}
        {mode === 'signup' && (
          <button className="auth-switch" type="button" onClick={() => setMode('signin')}>Already have an account? Sign in</button>
        )}
        {mode === 'forgot' && (
          <button className="auth-switch" type="button" onClick={() => setMode('signin')}>Back to sign in</button>
        )}
      </section>
    </main>
  );
}
