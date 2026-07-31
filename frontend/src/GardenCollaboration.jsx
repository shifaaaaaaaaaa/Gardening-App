import { useEffect, useState } from 'react';
import API from './api';

function formatExpiry(value) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function GardenCollaboration({ garden, onChanged, onLeft }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  async function loadCollaboration() {
    const response = await fetch(`${API}/api/gardens/${garden.id}/collaboration`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load collaborators.');
    setDetails(data);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`${API}/api/gardens/${garden.id}/collaboration`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load collaborators.');
        if (active) setDetails(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [garden.id]);

  async function createInvite() {
    setBusy(true);
    setCopied(false);
    setError('');
    try {
      const response = await fetch(`${API}/api/gardens/${garden.id}/invites`, { method: 'POST' });
      const invite = await response.json();
      if (!response.ok) throw new Error(invite.error || 'Could not create an invitation.');
      const url = `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(invite.token)}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      await loadCollaboration();
      window.setTimeout(() => setCopied(false), 3000);
    } catch (requestError) {
      setError(requestError.message || 'Could not copy the invitation link.');
    } finally {
      setBusy(false);
    }
  }

  async function revokeInvite(inviteId) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API}/api/gardens/${garden.id}/invites/${inviteId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Could not revoke the invitation.');
      await loadCollaboration();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.email || 'this collaborator'} from the garden?`)) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API}/api/gardens/${garden.id}/members/${member.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Could not remove the collaborator.');
      await Promise.all([loadCollaboration(), onChanged?.()]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function leaveGarden() {
    if (!window.confirm(`Leave “${garden.name}”? It will disappear from your account.`)) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API}/api/gardens/${garden.id}/members/me`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not leave this garden.');
      await onLeft?.();
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  }

  return (
    <section className="collaboration-panel glass">
      <div className="collaboration-panel-head">
        <div>
          <p className="collaboration-eyebrow">Shared tending</p>
          <h3>Collaborators</h3>
        </div>
        {details?.access.isOwner ? (
          <button type="button" onClick={createInvite} disabled={busy}>
            {copied ? 'Invitation copied' : busy ? 'Working…' : 'Invite an editor'}
          </button>
        ) : (
          <span className="collaboration-role">You’re an editor</span>
        )}
      </div>

      {loading && <p>Loading collaborators…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && details?.access.isOwner && (
        <p className="collaboration-help">
          Invitation links are single-use and expire after seven days. Send each person a fresh link.
        </p>
      )}

      {!!details?.members.length && (
        <ul className="collaboration-list">
          {details.members.map((member) => (
            <li key={member.id}>
              <span>
                <strong>{member.email || 'Collaborator'}</strong>
                <small>{member.isCurrentUser ? 'You · editor' : 'Editor'}</small>
              </span>
              {details.access.isOwner && !member.isCurrentUser && (
                <button type="button" onClick={() => removeMember(member)} disabled={busy}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!!details?.invites.length && (
        <div className="collaboration-pending">
          <strong>Pending invitations</strong>
          <ul className="collaboration-list">
            {details.invites.map((invite) => (
              <li key={invite.id}>
                <span>Editor link <small>Expires {formatExpiry(invite.expiresAt)}</small></span>
                <button type="button" onClick={() => revokeInvite(invite.id)} disabled={busy}>Revoke</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!loading && details && !details.access.isOwner && (
        <button className="collaboration-leave" type="button" onClick={leaveGarden} disabled={busy}>
          Leave this garden
        </button>
      )}
    </section>
  );
}
