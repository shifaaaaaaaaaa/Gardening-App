import { useState, useEffect, useRef } from 'react';

// Feature 32 — proactive notifications.
//
// A bell in the nav that aggregates each garden's derived alerts (frost / tasks
// this week / watering) from /api/gardens/:id/notifications. Dismissed alerts
// are remembered per-browser. The gardener can opt in to *foreground* browser
// notifications via the free Web Notifications API (no server, no VAPID) — a
// high-severity frost alert then also fires a desktop notification while the
// app is open. Background push (a service worker + VAPID) and email are the
// documented next step; this ships the valuable, zero-infra part now.

const API = 'http://localhost:3001';
const DISMISS_KEY = 'notifDismissed.v1';
const KIND_ICON = { frost: '❄', task: '✓', water: '💧' };

function loadDismissed() {
  try { return new Set(JSON.parse(localStorage.getItem(DISMISS_KEY) || '[]')); }
  catch { return new Set(); }
}

export default function NotificationBell() {
  const [notes, setNotes] = useState([]);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(loadDismissed);
  const [pushOn, setPushOn] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const firedRef = useRef(new Set());

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const gardens = await fetch(`${API}/api/gardens`).then((r) => r.json());
        const all = [];
        for (const g of gardens || []) {
          const data = await fetch(`${API}/api/gardens/${g.id}/notifications`).then((r) => r.json());
          for (const n of data.notifications || []) all.push({ ...n, gardenName: data.gardenName });
        }
        if (!cancelled) setNotes(all);
      } catch { /* offline — bell just stays empty */ }
    }
    load();
    const id = setInterval(load, 30 * 60 * 1000); // refresh every 30 min
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  useEffect(() => { localStorage.setItem(DISMISS_KEY, JSON.stringify([...dismissed])); }, [dismissed]);

  const active = notes.filter((n) => !dismissed.has(n.id));

  // Fire a foreground desktop notification for new high-severity alerts.
  useEffect(() => {
    if (!pushOn || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    for (const n of active) {
      if (n.severity === 'high' && !firedRef.current.has(n.id)) {
        firedRef.current.add(n.id);
        try { new Notification(`🌱 ${n.title}`, { body: n.body, tag: n.id }); } catch { /* ignore */ }
      }
    }
  }, [active, pushOn]);

  function enablePush() {
    if (typeof Notification === 'undefined') return;
    Notification.requestPermission().then((p) => setPushOn(p === 'granted'));
  }
  function dismiss(id) { setDismissed((cur) => new Set(cur).add(id)); }

  const count = active.length;

  return (
    <div className="notif-wrap">
      <button
        className={`nav-toggle notif-bell${count ? ' has-alerts' : ''}`}
        onClick={() => setOpen((o) => !o)}
        title="Alerts"
        aria-haspopup="true"
        aria-expanded={open}
      >
        🔔{count > 0 && <span className="notif-badge">{count}</span>}
      </button>
      {open && (
        <>
          <div className="more-backdrop" onClick={() => setOpen(false)} />
          <div className="notif-menu glass">
            <div className="notif-head">
              <strong>Alerts</strong>
              {typeof Notification !== 'undefined' && !pushOn && (
                <button className="notif-enable" onClick={enablePush}>Enable browser alerts</button>
              )}
              {pushOn && <span className="notif-on">Browser alerts on</span>}
            </div>
            {active.length === 0 ? (
              <p className="notif-empty">Nothing needs attention right now.</p>
            ) : (
              <ul className="notif-list">
                {active.map((n) => (
                  <li key={n.id} className={`notif-item sev-${n.severity}`}>
                    <span className="notif-icon" aria-hidden="true">{KIND_ICON[n.kind] || '•'}</span>
                    <div className="notif-body">
                      <div className="notif-title">{n.title}</div>
                      <div className="notif-text">{n.body}</div>
                      <div className="notif-garden">{n.gardenName}</div>
                    </div>
                    <button className="notif-x" onClick={() => dismiss(n.id)} aria-label="Dismiss">✕</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
