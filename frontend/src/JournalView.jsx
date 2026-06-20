import { useState, useEffect, useRef } from 'react';
import Timelapse from './Timelapse';

const API = 'http://localhost:3001';

// Categories shown in the picker, in display order. The Other (custom)
// category appears only when the gardener has added at least one custom
// type.
const CATEGORIES = [
  { value: 'milestone', label: 'Milestones' },
  { value: 'care', label: 'Plant care' },
  { value: 'problem', label: 'Problems' },
  { value: 'climate', label: 'Soil & climate' },
  { value: 'general', label: 'General' },
];

// Built-in entry types, grouped by category. `amountLabel` is the prompt
// for the optional detail field — null means no detail field is shown
// (e.g. a first-bloom record is just a date).
const ENTRY_TYPES = [
  // ----- Milestones -----
  { value: 'germinate', label: 'First germination', category: 'milestone', amountLabel: null },
  { value: 'transplant', label: 'Transplanted', category: 'milestone', amountLabel: 'From → to (e.g. tray → bed 1)' },
  { value: 'repot', label: 'Repotting / up-potting', category: 'milestone', amountLabel: 'Pot size or detail (e.g. 4" → 6")' },
  { value: 'harden-off', label: 'Hardening-off session', category: 'milestone', amountLabel: 'Hours outside today (e.g. 2 h, shade)' },
  { value: 'bloom', label: 'First bloom', category: 'milestone', amountLabel: null },
  { value: 'harvest', label: 'Harvest', category: 'milestone', amountLabel: 'Amount (e.g. 2 kg, 12 fruits)' },
  { value: 'seed-saved', label: 'Seeds saved', category: 'milestone', amountLabel: 'Variety / amount (e.g. Brandywine, 200 seeds)' },
  // ----- Plant care -----
  { value: 'water', label: 'Watering', category: 'care', amountLabel: 'Detail (e.g. 5 L, deep soak, drip 30 min)' },
  { value: 'fertilize', label: 'Fertilizer applied', category: 'care', amountLabel: 'Product (e.g. fish emulsion, 10-10-10)' },
  { value: 'spray', label: 'Spray / pesticide', category: 'care', amountLabel: 'Product used (e.g. neem oil)' },
  { value: 'prune', label: 'Pruning', category: 'care', amountLabel: null },
  { value: 'trellis', label: 'Trellising / staking', category: 'care', amountLabel: 'Support type (e.g. cage, A-frame, twine)' },
  { value: 'mulch', label: 'Mulching', category: 'care', amountLabel: 'Type and depth (e.g. 2" straw, leaf mold)' },
  // ----- Problems -----
  { value: 'pest', label: 'Pest sighting', category: 'problem', amountLabel: 'Pest (e.g. aphids, slugs, cabbage moths)' },
  { value: 'disease', label: 'Disease / problem', category: 'problem', amountLabel: 'Symptom (e.g. powdery mildew, blossom-end rot)' },
  { value: 'wildlife', label: 'Wildlife sighting', category: 'problem', amountLabel: 'What you saw (e.g. honeybees, rabbits, deer)' },
  { value: 'loss', label: 'Loss / damage', category: 'problem', amountLabel: 'What was lost (e.g. seedling died, frost burn)' },
  // ----- Soil & climate -----
  { value: 'soil', label: 'Soil amendment', category: 'climate', amountLabel: 'What you added (e.g. 2" compost, bone meal)' },
  { value: 'ph-reading', label: 'pH / EC reading', category: 'climate', amountLabel: 'Reading (e.g. pH 6.4, EC 1.8)' },
  { value: 'weather', label: 'Weather event', category: 'climate', amountLabel: 'Type (e.g. frost, hail, heatwave, heavy rain)' },
  { value: 'frost-protection', label: 'Frost protection', category: 'climate', amountLabel: 'What you did (e.g. sheets on, row cover doubled)' },
  { value: 'row-cover', label: 'Row cover on/off', category: 'climate', amountLabel: 'On or off + why (e.g. on, cabbage moths)' },
  // ----- General -----
  { value: 'note', label: 'Observation / note', category: 'general', amountLabel: null },
];

// Look up an entry type by its stored value. Falls back to a synthesized
// record for custom types (with a generic detail field) so any value
// stored in the database still has a label and a place to write detail.
function getType(value, customTypes) {
  const builtIn = ENTRY_TYPES.find((t) => t.value === value);
  if (builtIn) return builtIn;
  const custom = customTypes.find((c) => c.value === value);
  if (custom) return { ...custom, category: 'custom', amountLabel: 'Detail (optional)' };
  // Unknown value — render it readably and offer a free-form detail.
  return { value, label: value, category: 'custom', amountLabel: 'Detail (optional)' };
}

function typeLabel(value, customTypes) {
  return getType(value, customTypes).label;
}

function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Read a picked image file, shrink it to a manageable size, and return
// a base64 JPEG data URL. We resize so a phone photo doesn't end up as
// a 4 MB blob in the database — 800 px on the long edge at quality 0.8
// is plenty for the journal log (typically 60–150 KB per photo).
function fileToShrunkenDataUrl(file, maxDim = 800, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a valid image.'));
      img.onload = () => {
        // Figure out the resize ratio (never enlarge — only shrink).
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// A searchable, categorized picker for entry types. Behaves like a
// combobox: the input doubles as the search field; clicking opens a
// popup grouped by category; typing filters; if nothing matches, an
// "+ Use as custom type" row appears so the gardener can add their own.
//
// `allowAll` adds an "All entries" row at the top, used by the filter.
function TypeCombobox({
  value,
  customTypes,
  onChange,
  onAddCustom,
  onRemoveCustom,
  allowAll = false,
  allLabel = 'All entries',
  placeholder = 'Choose or search…',
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  // Close the popup when the gardener clicks anywhere outside the picker.
  useEffect(() => {
    function onDocClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selectedLabel =
    allowAll && value === 'all'
      ? allLabel
      : value
      ? typeLabel(value, customTypes)
      : '';

  const q = query.trim().toLowerCase();
  const matches = (text) => !q || text.toLowerCase().includes(q);

  // Build the visible list grouped by category, only including categories
  // that have at least one matching option after the filter.
  const grouped = CATEGORIES.map((cat) => ({
    ...cat,
    options: ENTRY_TYPES.filter(
      (t) => t.category === cat.value && (matches(t.label) || matches(t.value))
    ),
  })).filter((cat) => cat.options.length > 0);

  const customMatches = customTypes.filter((t) => matches(t.label));
  if (customMatches.length) {
    grouped.push({ value: 'custom', label: 'Other (custom)', options: customMatches });
  }

  // Offer to add the typed text as a new custom type — but only if it
  // isn't already a built-in or a saved custom.
  const canAddCustom =
    !!onAddCustom &&
    q.length > 0 &&
    !ENTRY_TYPES.some((t) => t.label.toLowerCase() === q || t.value.toLowerCase() === q) &&
    !customTypes.some((t) => t.label.toLowerCase() === q);

  function pick(typeValue) {
    onChange(typeValue);
    setQuery('');
    setOpen(false);
  }

  function addCustom() {
    const text = query.trim();
    if (!text) return;
    const created = onAddCustom(text);
    if (created) pick(created.value);
  }

  return (
    <span ref={wrapperRef} style={{ position: 'relative', display: 'inline-block' }}>
      <input
        value={open ? query : selectedLabel}
        placeholder={placeholder}
        onFocus={() => {
          setQuery('');
          setOpen(true);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        size={30}
      />
      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            zIndex: 10,
            background: 'var(--glass-bg-2)',
            border: '1px solid var(--glass-brd)',
            borderRadius: 4,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            maxHeight: 320,
            overflowY: 'auto',
            minWidth: 260,
            marginTop: 2,
          }}
        >
          {allowAll && (
            <div
              onClick={() => pick('all')}
              style={{
                padding: '6px 10px',
                cursor: 'pointer',
                fontWeight: value === 'all' ? 'bold' : 'normal',
              }}
            >
              {allLabel}
            </div>
          )}
          {grouped.length === 0 && !canAddCustom && (
            <div style={{ padding: '6px 10px', color: 'var(--text-faint)' }}>No matches.</div>
          )}
          {grouped.map((cat) => (
            <div key={cat.value}>
              <div
                style={{
                  padding: '4px 10px',
                  background: 'var(--glass-bg-2)',
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  letterSpacing: 0.5,
                }}
              >
                {cat.label}
              </div>
              {cat.options.map((t) => (
                <div
                  key={t.value}
                  onClick={() => pick(t.value)}
                  style={{
                    padding: '6px 10px',
                    cursor: 'pointer',
                    background: value === t.value ? 'color-mix(in oklab, var(--aqua) 12%, var(--glass-bg-2))' : 'transparent',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>{t.label}</span>
                  {/* Only custom types are removable. The button uses */}
                  {/* mousedown so the popup doesn't close before the */}
                  {/* click registers. */}
                  {cat.value === 'custom' && onRemoveCustom && (
                    <button
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onRemoveCustom(t.value);
                      }}
                      title="Remove this custom type from your list"
                      style={{
                        fontSize: '10px',
                        marginLeft: 8,
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--danger)',
                        cursor: 'pointer',
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}
          {canAddCustom && (
            <div
              onClick={addCustom}
              style={{
                padding: '8px 10px',
                cursor: 'pointer',
                borderTop: '1px solid var(--glass-brd)',
                color: 'var(--aqua)',
                fontWeight: 500,
              }}
            >
              + Use as custom type: “{query.trim()}”
            </div>
          )}
        </div>
      )}
    </span>
  );
}

function JournalView() {
  const [gardens, setGardens] = useState([]);
  const [selectedGardenId, setSelectedGardenId] = useState('');
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');

  // Custom entry types added by this gardener, remembered across sessions.
  // Shape: [{ value, label }]. `value` is the stable id stored on the
  // entry; `label` is what the gardener typed.
  const [customTypes, setCustomTypes] = useState(() => {
    const saved = localStorage.getItem('journal-custom-types');
    return saved ? JSON.parse(saved) : [];
  });

  // Fields for the "add an entry" form.
  const [entryType, setEntryType] = useState('harvest');
  const [entryDate, setEntryDate] = useState(todayStr());
  const [entryPlantId, setEntryPlantId] = useState('');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNotes, setEntryNotes] = useState('');
  // Photo attachment: stores a base64 JPEG data URL once a file has
  // been picked and shrunken. null = no photo on this entry.
  const [entryPhoto, setEntryPhoto] = useState(null);
  const [photoError, setPhotoError] = useState(null);
  // Lightbox: when a thumbnail is clicked, show the photo full-size.
  const [lightbox, setLightbox] = useState(null);
  const [showTimelapse, setShowTimelapse] = useState(false);

  function load() {
    return fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((gs) => {
        setGardens(gs);
        setSelectedGardenId((prev) => prev || (gs[0] ? gs[0].id : ''));
      });
  }

  useEffect(() => {
    Promise.all([
      load(),
      fetch(`${API}/api/plants`).then((r) => r.json()).then(setCatalog),
    ]).then(() => setLoading(false));
  }, []);

  // Persist the gardener's custom types so they survive a refresh.
  useEffect(() => {
    localStorage.setItem('journal-custom-types', JSON.stringify(customTypes));
  }, [customTypes]);

  // Turn a free-form label into a stable, unique value. We slugify the
  // label and tack on a short timestamp so two customs with the same
  // text don't collide.
  function addCustomType(label) {
    const trimmed = label.trim();
    if (!trimmed) return null;
    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30) || 'custom';
    const value = `custom-${slug}-${Date.now().toString(36).slice(-4)}`;
    const created = { value, label: trimmed };
    setCustomTypes((current) => [...current, created]);
    return created;
  }

  function removeCustomType(value) {
    setCustomTypes((current) => current.filter((t) => t.value !== value));
    // If the filter or form was pointing at the deleted type, reset.
    if (typeFilter === value) setTypeFilter('all');
    if (entryType === value) setEntryType('harvest');
  }

  // When a file is picked, shrink it on the spot and stash the data URL.
  // Errors get surfaced near the field so the gardener knows what happened.
  function handlePhotoPick(e) {
    setPhotoError(null);
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('That file is not an image.');
      e.target.value = '';
      return;
    }
    fileToShrunkenDataUrl(file)
      .then((url) => setEntryPhoto(url))
      .catch((err) => setPhotoError(err.message || 'Could not load that photo.'));
  }

  function addEntry(e) {
    e.preventDefault();
    const garden = gardens.find((g) => g.id === selectedGardenId);
    if (!garden) return;
    fetch(`${API}/api/gardens/${garden.id}/journal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: entryType,
        date: entryDate,
        plantId: entryPlantId || null,
        amount: entryAmount || null,
        notes: entryNotes,
        photoUrl: entryPhoto || null,
      }),
    }).then(() => {
      setEntryAmount('');
      setEntryNotes('');
      setEntryPlantId('');
      setEntryPhoto(null);
      setPhotoError(null);
      load();
    });
  }

  function removeEntry(id) {
    fetch(`${API}/api/journal/${id}`, { method: 'DELETE' }).then(load);
  }

  if (loading) return <p>Loading the journal…</p>;
  if (gardens.length === 0) {
    return <p>Create a garden first (in the My Gardens tab).</p>;
  }

  const garden = gardens.find((g) => g.id === selectedGardenId);
  const entries = garden ? garden.journal : [];
  const visible =
    typeFilter === 'all' ? entries : entries.filter((e) => e.type === typeFilter);
  const typeConfig = getType(entryType, customTypes);
  // Feature 41 — photos for the growth time-lapse, oldest first.
  const photoEntries = entries
    .filter((e) => e.photoUrl)
    .slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <div>
      <h2>Garden journal</h2>
      <label>
        Garden:{' '}
        <select
          value={selectedGardenId}
          onChange={(e) => setSelectedGardenId(e.target.value)}
        >
          {gardens.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {photoEntries.length > 1 && (
        <button style={{ marginLeft: 10 }} onClick={() => setShowTimelapse(true)}>
          🎞 Time-lapse ({photoEntries.length})
        </button>
      )}

      {/* Filter by entry type, using the same searchable, categorized */}
      {/* combobox as the form (with an extra "All entries" row). */}
      <div style={{ margin: '12px 0' }}>
        <label>
          Show:{' '}
          <TypeCombobox
            value={typeFilter}
            customTypes={customTypes}
            onChange={setTypeFilter}
            allowAll
            placeholder="Filter by type…"
          />
        </label>
      </div>

      {/* The log */}
      {visible.length === 0 ? (
        <p>No entries yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {visible.map((e) => (
            <li
              key={e.id}
              style={{
                padding: '8px 0',
                borderBottom: '1px solid var(--glass-brd)',
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
              }}
            >
              {/* Thumbnail: only renders when the entry actually has a photo. */}
              {e.photoUrl && (
                <img
                  src={e.photoUrl}
                  alt=""
                  onClick={() => setLightbox(e.photoUrl)}
                  style={{
                    width: 64,
                    height: 64,
                    objectFit: 'cover',
                    borderRadius: 4,
                    border: '1px solid var(--glass-brd)',
                    cursor: 'zoom-in',
                    flexShrink: 0,
                  }}
                />
              )}
              <div style={{ flex: 1 }}>
                <strong>{typeLabel(e.type, customTypes)}</strong> · {formatDate(e.date)}
                {e.plant ? ` · ${e.plant.name}` : ''}
                {e.amount ? ` · ${e.amount}` : ''}
                {e.notes ? ` — ${e.notes}` : ''}{' '}
                <button
                  onClick={() => removeEntry(e.id)}
                  title="Delete entry"
                  style={{ fontSize: '11px' }}
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Add an entry */}
      <h3>Add an entry</h3>
      <form onSubmit={addEntry}>
        <div>
          <label>
            Type:{' '}
            <TypeCombobox
              value={entryType}
              customTypes={customTypes}
              onChange={setEntryType}
              onAddCustom={addCustomType}
              onRemoveCustom={removeCustomType}
              placeholder="Choose or type a new kind…"
            />
          </label>{' '}
          <label>
            Date:{' '}
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </label>
        </div>
        <div>
          <label>
            Plant (optional):{' '}
            <select value={entryPlantId} onChange={(e) => setEntryPlantId(e.target.value)}>
              <option value="">— none —</option>
              {catalog.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {typeConfig && typeConfig.amountLabel && (
          <div>
            <label>
              {typeConfig.amountLabel}:{' '}
              <input
                value={entryAmount}
                onChange={(e) => setEntryAmount(e.target.value)}
                size={36}
              />
            </label>
          </div>
        )}
        <div>
          <label>
            Notes:{' '}
            <input
              value={entryNotes}
              onChange={(e) => setEntryNotes(e.target.value)}
              size={40}
            />
          </label>
        </div>
        {/* Photo attachment — any entry type can have one. Photos are */}
        {/* shrunk to ~800 px and stored as base64 JPEG so we don't need */}
        {/* a separate file-hosting service. */}
        <div style={{ marginTop: 8 }}>
          <label>
            Photo (optional):{' '}
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoPick}
              key={entryPhoto || 'empty'}
            />
          </label>
          {photoError && (
            <span style={{ color: 'var(--danger)', marginLeft: 8 }}>{photoError}</span>
          )}
          {entryPhoto && (
            <div style={{ marginTop: 6 }}>
              <img
                src={entryPhoto}
                alt="Photo preview"
                style={{
                  maxWidth: 140,
                  maxHeight: 140,
                  border: '1px solid var(--glass-brd)',
                  borderRadius: 4,
                  display: 'block',
                }}
              />
              <button
                type="button"
                onClick={() => setEntryPhoto(null)}
                style={{ fontSize: '11px', marginTop: 4 }}
              >
                Remove photo
              </button>
            </div>
          )}
        </div>
        <button type="submit" style={{ marginTop: 8 }}>
          Add entry
        </button>
      </form>

      {/* Lightbox — clicking a thumbnail brings up the photo full-size, */}
      {/* with a click-anywhere-to-close backdrop. */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            cursor: 'zoom-out',
          }}
        >
          <img
            src={lightbox}
            alt="Journal photo"
            style={{ maxWidth: '90vw', maxHeight: '90vh', boxShadow: '0 4px 24px black' }}
          />
        </div>
      )}

      {showTimelapse && (
        <Timelapse photos={photoEntries} onClose={() => setShowTimelapse(false)} />
      )}
    </div>
  );
}

export default JournalView;
