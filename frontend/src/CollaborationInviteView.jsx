import { useEffect, useState } from 'react';
import API from './api';
import { useAuth } from './AuthContext';

function returnToApp() {
  window.location.assign(window.location.pathname);
}

export default function CollaborationInviteView({ inviteToken }) {
  const { user } = useAuth();
  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(`${API}/api/invites/${encodeURIComponent(inviteToken)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load this invitation.');
        if (active) setInvite(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [inviteToken]);

  async function acceptInvite() {
    setAccepting(true);
    setError('');
    try {
      const response = await fetch(
        `${API}/api/invites/${encodeURIComponent(inviteToken)}/accept`,
        { method: 'POST' },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not accept this invitation.');
      setAccepted(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setAccepting(false);
    }
  }

  if (loading) return <main className="auth-shell"><p>Opening garden invitation…</p></main>;

  if (error && !invite) {
    return (
      <main className="auth-shell">
        <section className="auth-card glass collaboration-invite-card">
          <p className="collaboration-eyebrow">Garden collaboration</p>
          <h1>This invitation is unavailable</h1>
          <p className="auth-error" role="alert">{error}</p>
          <p>It may have expired, been revoked, or already been used.</p>
          <button className="primary" type="button" onClick={returnToApp}>Open Garden Planner</button>
        </section>
      </main>
    );
  }

  if (accepted) {
    return (
      <main className="auth-shell">
        <section className="auth-card glass collaboration-invite-card">
          <p className="collaboration-eyebrow">Invitation accepted</p>
          <h1>You can now edit {accepted.garden.name}</h1>
          <p>This garden will appear in My Gardens alongside the gardens you own.</p>
          <button className="primary" type="button" onClick={returnToApp}>Open the garden</button>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-shell">
      <section className="auth-card glass collaboration-invite-card">
        <p className="collaboration-eyebrow">Garden collaboration</p>
        <h1>Help tend {invite.garden.name}</h1>
        <p>
          You were invited as an <strong>editor</strong>. Editors can update this garden’s
          beds, planting plan, tasks, journal, soil records, seeds, and weather location.
        </p>
        <p className="collaboration-account">Accepting as {user?.email || 'your signed-in account'}</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <div className="collaboration-invite-actions">
          {invite.alreadyHasAccess ? (
            <button className="primary" type="button" onClick={acceptInvite} disabled={accepting}>
              {accepting ? 'Opening…' : 'Continue to the garden'}
            </button>
          ) : (
            <button className="primary" type="button" onClick={acceptInvite} disabled={accepting}>
              {accepting ? 'Accepting…' : 'Accept invitation'}
            </button>
          )}
          <button type="button" onClick={returnToApp}>Not now</button>
        </div>
      </section>
    </main>
  );
}
