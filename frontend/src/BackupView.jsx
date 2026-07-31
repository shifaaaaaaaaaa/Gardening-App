import { useState } from 'react';
import API from './api';

// Data export / import (backup & restore).
//
// Export downloads a single JSON file with all the gardener's server data plus
// the browser-only preferences that aren't on the server yet (custom journal
// types, reminder times, units). The account wishlist is included by the API.
// Import restores it — a destructive
// replace, so it asks for confirmation first. This is the gardener's insurance
// today and the migration path into per-user accounts later.

const LOCAL_KEYS = ['journal-custom-types', 'reminderWeekday', 'reminderWeekend', 'unitSystem'];

function collectLocalPrefs() {
  const prefs = {};
  for (const k of LOCAL_KEYS) {
    const v = localStorage.getItem(k);
    if (v != null) prefs[k] = v;
  }
  return prefs;
}

export default function BackupView() {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  async function exportData() {
    setBusy(true); setStatus(null);
    try {
      const data = await fetch(`${API}/api/export`).then((r) => r.json());
      data.localPrefs = collectLocalPrefs();
      const stamp = (data.exportedAt || '').slice(0, 10) || 'backup';
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `garden-planner-backup-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus({ ok: true, msg: `Exported ${data.gardens?.length || 0} garden(s).` });
    } catch (e) {
      setStatus({ ok: false, msg: `Export failed: ${e.message}` });
    } finally { setBusy(false); }
  }

  async function importData(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Restoring will REPLACE all of your current gardens and records with the backup. This cannot be undone. Continue?')) return;
    setBusy(true); setStatus(null);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const res = await fetch(`${API}/api/import`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || body.error || 'Import failed');
      // Restore the browser-only prefs too.
      if (data.localPrefs) {
        for (const [k, v] of Object.entries(data.localPrefs)) localStorage.setItem(k, v);
      }
      setStatus({ ok: true, msg: `Restored ${body.restored?.gardens || 0} garden(s). Reloading…` });
      setTimeout(() => window.location.reload(), 1200);
    } catch (e) {
      setStatus({ ok: false, msg: `Import failed: ${e.message}` });
    } finally { setBusy(false); }
  }

  return (
    <div className="view-surface">
      <h1>Backup &amp; restore</h1>
      <p className="bk-lead">
        Download a complete backup of your gardens, plans, beds, journal, and records as a single file —
        keep it safe, move to a new device, or restore after a mistake. The backup also carries your
        wishlist and preferences.
      </p>

      <section className="glass bk-card">
        <h2>Export</h2>
        <p>Save everything to a <code>.json</code> file on this device.</p>
        <button className="bk-btn primary" onClick={exportData} disabled={busy}>
          {busy ? 'Working…' : 'Download backup'}
        </button>
      </section>

      <section className="glass bk-card">
        <h2>Restore</h2>
        <p className="bk-warn">Restoring <strong>replaces</strong> all your current data with the backup file. There's no undo.</p>
        <label className="bk-btn">
          <input type="file" accept="application/json,.json" onChange={importData} hidden disabled={busy} />
          Choose a backup file…
        </label>
      </section>

      {status && <p className={status.ok ? 'bk-ok' : 'bk-err'}>{status.msg}</p>}
    </div>
  );
}
