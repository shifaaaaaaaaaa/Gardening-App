import { useState, useEffect } from 'react';

// The Garden Assistant tab — a scoped AI agent that answers gardening
// questions and diagnoses plant problems from a photo. It talks to the
// backend at /api/assistant/*; the model itself is configured server-side
// (see backend/assistant.js). Until a key is set, the backend reports
// "not configured" and this view shows a friendly setup note.

const API = 'http://localhost:3001';

// A stable per-browser key so the per-user rate limit is meaningful even
// before real accounts exist (Phase 8). Sent as the x-user-key header.
function getUserKey() {
  let k = localStorage.getItem('assistantUserKey');
  if (!k) {
    k = 'u_' + Math.random().toString(36).slice(2);
    localStorage.setItem('assistantUserKey', k);
  }
  return k;
}

// Read a picked image, shrink it to 800px on the long edge at JPEG q0.8, and
// return a base64 data URL — same approach the Journal uses, so a phone photo
// stays small (~60–150 KB) before it's sent to the model.
function fileToShrunkenDataUrl(file, maxDim = 1024, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a valid image.'));
      img.onload = () => {
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const card = {
  border: '1px solid var(--glass-brd)',
  background: 'var(--glass-bg-2)',
  borderRadius: 8,
  padding: '12px 14px',
  marginTop: 12,
};
const heading = {
  margin: '0 0 6px',
  fontSize: 13,
  textTransform: 'uppercase',
  color: 'var(--green-bright)',
  letterSpacing: 0.5,
};

function ConfidenceBar({ value }) {
  const pct = Math.round((value || 0) * 100);
  const color = pct >= 70 ? 'var(--green-bright)' : pct >= 45 ? 'var(--gold)' : 'var(--terracotta)';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={{ width: 80, height: 8, background: 'var(--glass-brd)', borderRadius: 4, overflow: 'hidden' }}>
        <span style={{ display: 'block', width: `${pct}%`, height: '100%', background: color }} />
      </span>
      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{pct}%</span>
    </span>
  );
}

export default function AssistantView() {
  const [status, setStatus] = useState(null); // {configured, provider, model, rateLimit}
  const [gardens, setGardens] = useState([]);
  const [gardenId, setGardenId] = useState('');
  const [question, setQuestion] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [imgError, setImgError] = useState(null);
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [logNote, setLogNote] = useState(null);

  // Developer feedback loop UI
  const [showDev, setShowDev] = useState(false);
  const [feedback, setFeedback] = useState([]);

  useEffect(() => {
    refreshStatus();
    fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((data) => setGardens(data))
      .catch(() => setGardens([]));
  }, []);

  function refreshStatus() {
    fetch(`${API}/api/assistant/status`, { headers: { 'x-user-key': getUserKey() } })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ configured: false, note: 'Could not reach the backend.' }));
  }

  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgError(null);
    try {
      setImageDataUrl(await fileToShrunkenDataUrl(file));
    } catch (err) {
      setImgError(err.message);
    }
  }

  async function ask() {
    if (!question.trim() && !imageDataUrl) return;
    setAsking(true);
    setError(null);
    setResult(null);
    setLogNote(null);
    try {
      const res = await fetch(`${API}/api/assistant/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-key': getUserKey() },
        body: JSON.stringify({ question: question.trim(), imageDataUrl, gardenId: gardenId || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || data.error || 'Something went wrong.');
        if (data.rateLimit) setStatus((s) => ({ ...s, rateLimit: data.rateLimit }));
        return;
      }
      setResult(data);
      if (data.rateLimit) setStatus((s) => ({ ...s, rateLimit: data.rateLimit }));
    } catch {
      setError('Could not reach the assistant. Is the backend running?');
    } finally {
      setAsking(false);
    }
  }

  // Save a diagnosis to the selected garden's journal, with the photo.
  async function logToJournal() {
    if (!gardenId || !result) return;
    const top = result.likelyConditions?.[0];
    try {
      const res = await fetch(`${API}/api/gardens/${gardenId}/journal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'Issue spotted',
          date: new Date().toISOString().slice(0, 10),
          amount: top ? top.name : 'Assistant diagnosis',
          notes: result.answer,
          photoUrl: imageDataUrl || null,
        }),
      });
      if (!res.ok) throw new Error();
      setLogNote('Saved to this garden’s journal.');
    } catch {
      setLogNote('Could not save to journal.');
    }
  }

  function loadFeedback() {
    fetch(`${API}/api/assistant/feedback`)
      .then((r) => r.json())
      .then(setFeedback)
      .catch(() => setFeedback([]));
  }

  function toggleDev() {
    const next = !showDev;
    setShowDev(next);
    if (next) loadFeedback();
  }

  async function reviewFeedback(id, del) {
    await fetch(`${API}/api/assistant/feedback/${id}`, {
      method: del ? 'DELETE' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: del ? undefined : JSON.stringify({ status: 'reviewed' }),
    });
    loadFeedback();
  }

  const rl = status?.rateLimit;

  return (
    <div style={{ maxWidth: 760 }}>
      <h1>Garden Assistant</h1>
      <p style={{ color: 'var(--text-muted)', marginTop: -8 }}>
        Ask any gardening question, or upload a photo of a struggling plant for a diagnosis. The
        assistant knows this app and your gardens — and stays strictly on gardening.
      </p>

      {/* Setup / status banner */}
      {status && !status.configured && (
        <div style={{ ...card, background: 'color-mix(in oklab, var(--gold) 16%, var(--glass-bg-2))', borderColor: 'var(--gold)' }}>
          <h3 style={heading}>Assistant not set up yet</h3>
          <p style={{ margin: 0, fontSize: 14 }}>
            {status.note} Add a free OpenRouter key to <code>backend/.env</code> as
            {' '}<code>OPENROUTER_API_KEY=…</code> and restart the backend. See the comments at the
            top of <code>backend/assistant.js</code> for the full steps (including a local Ollama
            option).
          </p>
        </div>
      )}

      {status?.configured && (
        <p style={{ fontSize: 12, color: 'var(--text-faint)' }}>
          Model: {status.model} · via {status.provider}
          {rl && ` · ${rl.userRemaining}/${rl.userLimit} questions left today`}
        </p>
      )}

      {/* Ask form */}
      <div style={{ marginTop: 8 }}>
        {gardens.length > 0 && (
          <div style={{ marginBottom: 8 }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Garden context (optional):{' '}
              <select value={gardenId} onChange={(e) => setGardenId(e.target.value)}>
                <option value="">None — general question</option>
                {gardens.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. Why are my tomato leaves curling? Or: what should I plant next to basil?"
          rows={3}
          style={{ width: '100%', padding: 8, boxSizing: 'border-box', fontFamily: 'inherit' }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
          <label style={{ fontSize: 13 }}>
            Photo (optional, for diagnosis):{' '}
            <input type="file" accept="image/*" onChange={handlePhoto} />
          </label>
          {imageDataUrl && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <img
                src={imageDataUrl}
                alt="to diagnose"
                style={{ height: 40, borderRadius: 4, border: '1px solid var(--glass-brd)' }}
              />
              <button onClick={() => setImageDataUrl(null)} style={{ fontSize: 12 }}>
                remove
              </button>
            </span>
          )}
        </div>
        {imgError && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{imgError}</p>}

        <div style={{ marginTop: 10 }}>
          <button
            onClick={ask}
            disabled={asking || !status?.configured || (!question.trim() && !imageDataUrl)}
            style={{
              background: 'var(--green-bright)',
              color: 'white',
              border: 'none',
              borderRadius: 6,
              padding: '8px 18px',
              cursor: 'pointer',
              fontSize: 15,
            }}
          >
            {asking ? 'Thinking…' : 'Ask the assistant'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ ...card, background: 'color-mix(in oklab, var(--danger) 16%, var(--glass-bg-2))', borderColor: 'var(--glass-brd)' }}>
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {/* Answer */}
      {result && (
        <div style={card}>
          <h3 style={heading}>
            {result.kind === 'diagnosis' ? 'Diagnosis' : result.kind === 'refusal' ? 'Note' : 'Answer'}
            {result.answered === false && ' (uncertain)'}
          </h3>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{result.answer}</p>

          {result.likelyConditions?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <h4 style={{ ...heading, fontSize: 12 }}>Most likely</h4>
              {result.likelyConditions.map((c, i) => (
                <div
                  key={i}
                  style={{
                    background: 'var(--glass-bg-2)',
                    border: '1px solid var(--glass-brd)',
                    borderRadius: 6,
                    padding: '8px 10px',
                    marginBottom: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>
                      {c.name}{' '}
                      <span style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>
                        {c.kind}
                      </span>
                    </strong>
                    <ConfidenceBar value={c.confidence} />
                  </div>
                  {c.reasoning && (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{c.reasoning}</div>
                  )}
                  {c.organicTreatment && (
                    <div style={{ fontSize: 13, marginTop: 4 }}>
                      <strong>Organic treatment:</strong> {c.organicTreatment}
                    </div>
                  )}
                </div>
              ))}
              <p style={{ fontSize: 12, color: 'var(--gold)', background: 'color-mix(in oklab, var(--gold) 16%, var(--glass-bg-2))', padding: '6px 10px', borderRadius: 6, margin: '4px 0 0' }}>
                ⚠ Advisory only — confirm with your local cooperative-extension service or a master
                gardener before applying any treatment.
              </p>
            </div>
          )}

          {result.references?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <h4 style={{ ...heading, fontSize: 12 }}>In your Reference tab</h4>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {result.references.map((r) => (
                  <span
                    key={r.id}
                    style={{
                      fontSize: 12,
                      background: 'color-mix(in oklab, var(--green) 14%, var(--glass-bg-2))',
                      border: '1px solid var(--glass-brd)',
                      borderRadius: 12,
                      padding: '3px 10px',
                    }}
                  >
                    {r.name} · {r.kind}
                  </span>
                ))}
              </div>
            </div>
          )}

          {gardenId && result.kind === 'diagnosis' && (
            <div style={{ marginTop: 12 }}>
              <button onClick={logToJournal}>Log this to the garden journal</button>
              {logNote && <span style={{ marginLeft: 8, fontSize: 13, color: 'var(--green-bright)' }}>{logNote}</span>}
            </div>
          )}

          {result.loggedFeedback && (
            <p style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 12, marginBottom: 0 }}>
              I wasn't fully confident here, so I've flagged this question for the developer to improve
              the assistant.
            </p>
          )}
        </div>
      )}

      {/* Developer feedback loop */}
      <div style={{ marginTop: 24, borderTop: '1px solid var(--glass-brd)', paddingTop: 12 }}>
        <button onClick={toggleDev} style={{ fontSize: 13 }}>
          {showDev ? '▾' : '▸'} Developer: questions the assistant couldn't answer
        </button>
        {showDev && (
          <div style={{ marginTop: 8 }}>
            {feedback.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-faint)' }}>
                Nothing logged yet. When the assistant can't confidently answer a real gardening
                question, it shows up here so you know what to build or teach it next.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {feedback.map((f) => (
                  <li
                    key={f.id}
                    style={{
                      border: '1px solid var(--glass-brd)',
                      borderRadius: 6,
                      padding: '8px 10px',
                      marginBottom: 6,
                      opacity: f.status === 'reviewed' ? 0.55 : 1,
                    }}
                  >
                    <div style={{ fontSize: 14 }}>
                      <strong>{f.question}</strong> {f.hadImage && <span title="had a photo">📷</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
                      {f.reason || 'no reason given'}
                      {f.confidence != null && ` · confidence ${Math.round(f.confidence * 100)}%`}
                      {' · '}
                      {new Date(f.createdAt).toLocaleDateString()}
                      {f.status === 'reviewed' && ' · reviewed'}
                    </div>
                    <div style={{ marginTop: 6, display: 'flex', gap: 8 }}>
                      {f.status !== 'reviewed' && (
                        <button onClick={() => reviewFeedback(f.id, false)} style={{ fontSize: 12 }}>
                          Mark reviewed
                        </button>
                      )}
                      <button onClick={() => reviewFeedback(f.id, true)} style={{ fontSize: 12 }}>
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
