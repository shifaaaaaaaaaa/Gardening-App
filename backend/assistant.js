// Garden Assistant — the scoped AI agent (a new feature, added after Phase 9).
//
// WHAT IT DOES
//   The assistant answers gardening questions and diagnoses plant problems
//   from an uploaded photo. It is deliberately SCOPED: a strict system prompt
//   keeps it on gardening only, and it is told about the app's own features so
//   it can guide the gardener to the right screen ("use the Calendar tab to…").
//   When it cannot answer something confidently, it says so AND flags the
//   question for the developer (see needsDeveloper below) so the app can learn.
//
// HOW IT TALKS TO A MODEL — a swappable provider
//   The model is an OPEN-SOURCE vision/chat LLM reached through a provider
//   adapter. Two are built in:
//     • openrouter (default) — free-tier hosted models; works in deployment.
//     • ollama               — a model running locally; free + private for dev.
//   Choose with ASSISTANT_PROVIDER. Both speak the same ask() contract, so the
//   rest of the app never knows or cares which one is active. A specialized
//   plant-disease classifier could be added later as a third provider without
//   touching server.js or the frontend.
//
// STUB PATTERN (mirrors perenual.js)
//   Until a key/endpoint is configured, isConfigured() returns false and ask()
//   is never called — the API returns a friendly 503. Nothing else breaks.
//
// ACTIVATION (OpenRouter, the recommended path)
//   1. Make a free account at https://openrouter.ai and create an API key.
//   2. In backend/.env add:
//        OPENROUTER_API_KEY=sk-or-...
//      (optional) ASSISTANT_MODEL=meta-llama/llama-3.2-11b-vision-instruct:free
//        Pick any *vision-capable* free model from https://openrouter.ai/models
//        (filter by "free" + "vision"); free model names change over time, so
//        confirm the current one. A vision model is required for photo diagnosis.
//   3. Restart the backend. That's it.
//
// ACTIVATION (Ollama, local/offline alternative)
//   1. Install Ollama (https://ollama.com) and pull a vision model:
//        ollama pull llama3.2-vision
//   2. In backend/.env add:
//        ASSISTANT_PROVIDER=ollama
//        ASSISTANT_MODEL=llama3.2-vision
//      (optional) OLLAMA_URL=http://localhost:11434
//   3. Restart the backend.
//
// The .env file is gitignored, so no key ever reaches GitHub.

const PROVIDER = (process.env.ASSISTANT_PROVIDER || 'openrouter').toLowerCase();
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const MODEL =
  process.env.ASSISTANT_MODEL ||
  (PROVIDER === 'ollama'
    ? 'llama3.2-vision'
    : 'meta-llama/llama-3.2-11b-vision-instruct:free');

// Confidence at/below which we treat an answer as "not good enough" and flag
// it for the developer even if the model claimed to answer. Tunable via env.
const LOW_CONFIDENCE = Number(process.env.ASSISTANT_LOW_CONFIDENCE) || 0.45;

function isConfigured() {
  if (PROVIDER === 'ollama') return true; // assumed reachable locally
  return !!process.env.OPENROUTER_API_KEY;
}

function status() {
  return {
    configured: isConfigured(),
    provider: PROVIDER,
    model: MODEL,
    note: isConfigured()
      ? `Assistant is live via ${PROVIDER} (${MODEL}).`
      : 'Set OPENROUTER_API_KEY in backend/.env (or ASSISTANT_PROVIDER=ollama) to activate the assistant.',
  };
}

// ---------------------------------------------------------------------------
// The system prompt — what the agent is, what it knows, and how to respond.
// ---------------------------------------------------------------------------

// A compact description of everything the app can do, so the agent can point
// the gardener to the right feature instead of only answering in the abstract.
// Keep this in sync with PROJECT_PLAN.md section 2 as features change.
const APP_CAPABILITIES = `
This assistant lives inside "Garden Planner", a web app. The app already has:
- Plant catalog: ~237 plants (vegetables, herbs, flowers, natives) with varieties, botanical families, sun/spacing/days-to-maturity, companions, and care tips. (Plants tab)
- My Gardens: multiple gardens, each with a hardiness zone, location, seasons (per year), a budget range, soil-test logs, and a seed inventory. (My Gardens tab)
- Scheduling engine: computes sow/harden-off/transplant/harvest dates from the garden's frost dates and each plant's timing; handles seed vs. seedling, manual date overrides, variety-specific maturity, and "too late from seed" rescue advice.
- Calendar: a visual season timeline per plant, succession crops, and themed templates (salad, herb, pollinator, cut-flower, beginner, Three Sisters). (Calendar tab)
- Designer: drag-and-drop beds to scale, spacing guidance, square-foot mode, companion hints, crop-rotation warnings. (Designer tab)
- Tasks: a "This Week" list generated from the plan, fertilizing reminders, .ics calendar export, and a printable garden plan. (Tasks tab)
- Journal: harvest/spray/bloom and 20+ other entry types, photos, and a season-by-season history. (Journal + History tabs)
- Tools: fertilizer, soil-volume, pH-adjuster, plant-spacing, weather-aware watering, and growing-degree-day calculators. (Tools tab)
- Reference: a curated pest & disease library with organic treatments. (Reference tab)
- Weather: current + 7-day forecast, frost alerts, and weather-aware watering, per garden via Open-Meteo. (Weather tab)
- Units: every measurement can be shown in metric or imperial.
`.trim();

function buildSystemPrompt(context) {
  const ctxBlock = context && context.trim()
    ? `\n\nHERE IS THE GARDENER'S OWN DATA (use it to personalize answers):\n${context.trim()}`
    : '';

  return `You are the Garden Planner Assistant: a friendly, knowledgeable gardening expert and horticulturalist embedded in a gardening app.

SCOPE — this is strict:
- ONLY help with gardening, horticulture, plants, soil, pests/diseases, and using the Garden Planner app itself.
- If asked anything outside gardening (politics, coding, personal advice, general trivia, etc.), politely decline and steer back to gardening. Treat that as "not answered" (answered=false, needsDeveloper=false, reason="out of scope").

APP AWARENESS:
${APP_CAPABILITIES}
When useful, tell the gardener WHICH tab/feature of the app to use.${ctxBlock}

PHOTO DIAGNOSIS — when an image is provided:
- Identify the most likely plant problems (disease, pest, nutrient, environmental). Give 1–3 candidates, most likely first, each with a confidence 0–1 and short reasoning tied to what's visible.
- This is ADVISORY, never definitive. Always include a note to confirm with a local cooperative-extension service or master gardener before applying treatments.
- If the image is not a plant, or is too blurry/dark to judge, set answered=false with a clear reason.

HONESTY & THE DEVELOPER FEEDBACK LOOP:
- If you are NOT confident, or the question needs data the app doesn't give you, say so plainly. Do not invent facts.
- Set needsDeveloper=true when the gardener asked a reasonable gardening question you could not answer well (missing knowledge or missing app data) — NOT for out-of-scope questions. The app logs these so the developer can improve the assistant.

RESPONSE FORMAT — reply with ONLY a single JSON object, no markdown, no prose around it:
{
  "answered": boolean,            // did you give a useful gardening answer?
  "confidence": number,           // 0..1, your confidence in the answer
  "kind": string,                 // "qa" | "diagnosis" | "app-help" | "refusal"
  "answer": string,               // your reply to the gardener, in plain friendly text
  "likelyConditions": [           // ONLY for photo diagnosis; else []
    { "name": string, "kind": "disease"|"pest"|"nutrient"|"environmental", "confidence": number, "reasoning": string, "organicTreatment": string }
  ],
  "suggestedReferenceNames": [string],  // names of pests/diseases to look up in the app's Reference tab; else []
  "needsDeveloper": boolean,      // true if a reasonable gardening question went unanswered
  "reason": string                // short reason when answered=false or needsDeveloper=true; else ""
}`;
}

// ---------------------------------------------------------------------------
// Provider adapters. Each returns the raw assistant text (expected JSON).
// ---------------------------------------------------------------------------

// Build the user-turn content. OpenRouter (OpenAI-style) takes an array with
// text + image_url parts; a data URL is accepted directly for the image.
function userContent(question, imageDataUrl) {
  const text = question && question.trim()
    ? question.trim()
    : 'Please look at this plant photo and tell me what might be wrong.';
  if (!imageDataUrl) return text; // text-only turn can be a plain string
  return [
    { type: 'text', text },
    { type: 'image_url', image_url: { url: imageDataUrl } },
  ];
}

async function callOpenRouter(system, question, imageDataUrl) {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      // Optional attribution headers OpenRouter likes; harmless if unset.
      'HTTP-Referer': process.env.APP_PUBLIC_URL || 'http://localhost:5173',
      'X-Title': 'Garden Planner',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userContent(question, imageDataUrl) },
      ],
      temperature: 0.3,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`OpenRouter returned ${res.status}: ${body.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callOllama(system, question, imageDataUrl) {
  // Ollama's /api/chat takes images as an array of base64 strings (no data:
  // prefix) on the message, alongside plain text content.
  const message = { role: 'user', content: question?.trim() || 'What might be wrong with this plant?' };
  if (imageDataUrl) {
    message.images = [imageDataUrl.replace(/^data:image\/[a-z]+;base64,/i, '')];
  }
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      options: { temperature: 0.3 },
      messages: [{ role: 'system', content: system }, message],
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`Ollama returned ${res.status}: ${body.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return data.message?.content || '';
}

// Pull a JSON object out of the model's reply, tolerating ```json fences or
// stray prose. Returns null if nothing parseable is found.
function extractJson(text) {
  if (!text) return null;
  let s = text.trim();
  // Strip a leading/trailing markdown code fence if present.
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  try {
    return JSON.parse(s);
  } catch {
    // Fall back: grab the outermost {...}.
    const first = s.indexOf('{');
    const last = s.lastIndexOf('}');
    if (first !== -1 && last > first) {
      try {
        return JSON.parse(s.slice(first, last + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

// Normalize whatever the model returned into our stable result shape, and
// apply the low-confidence → needsDeveloper rule.
function normalize(parsed, rawText) {
  if (!parsed) {
    // The model replied but not in JSON — still return its words, and flag it
    // for the developer since our contract wasn't honored.
    return {
      answered: false,
      confidence: 0,
      kind: 'qa',
      answer: rawText?.trim() || "I couldn't form an answer just now. Please try rephrasing.",
      likelyConditions: [],
      suggestedReferenceNames: [],
      needsDeveloper: true,
      reason: 'Model did not return structured output.',
    };
  }
  const confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 0.5;
  const answered = parsed.answered !== false;
  const outOfScope = parsed.reason && /out of scope/i.test(parsed.reason);
  // Flag for the developer if the model asked us to, OR a reasonable question
  // came back unanswered / low-confidence — but never for out-of-scope asks.
  const needsDeveloper =
    !outOfScope &&
    (parsed.needsDeveloper === true || !answered || confidence <= LOW_CONFIDENCE);

  return {
    answered,
    confidence,
    kind: parsed.kind || (parsed.likelyConditions?.length ? 'diagnosis' : 'qa'),
    answer: parsed.answer || '',
    likelyConditions: Array.isArray(parsed.likelyConditions) ? parsed.likelyConditions : [],
    suggestedReferenceNames: Array.isArray(parsed.suggestedReferenceNames)
      ? parsed.suggestedReferenceNames
      : [],
    needsDeveloper,
    reason: parsed.reason || '',
  };
}

// The single entry point the server uses.
//   question     - the gardener's text (may be empty if only a photo)
//   imageDataUrl - a data: URL of the (already shrunken) photo, or null
//   context      - a plain-text summary of the gardener's own data, or ''
async function ask({ question, imageDataUrl, context }) {
  if (!isConfigured()) {
    throw Object.assign(new Error('Assistant not configured'), { status: 503 });
  }
  const system = buildSystemPrompt(context);
  const raw =
    PROVIDER === 'ollama'
      ? await callOllama(system, question, imageDataUrl)
      : await callOpenRouter(system, question, imageDataUrl);
  return normalize(extractJson(raw), raw);
}

// Feature 33 — seed-packet OCR. Reuses the same vision provider plumbing as the
// assistant, with a narrow extraction prompt. Returns a structured draft the
// gardener confirms before it's added to the seed inventory — never auto-saved.
const SEED_PACKET_PROMPT = `You read a photo of a SEED PACKET and extract its growing facts.
Return ONLY a JSON object, no prose, with these keys:
{
  "readable": true | false,        // false if it's not a seed packet or too blurry/dark
  "plantName": string,             // the crop, e.g. "Tomato" (null if unknown)
  "variety": string | null,        // the named variety, e.g. "Sungold"
  "daysToMaturity": number | null, // a single number if a range, use the midpoint
  "sowTiming": string | null,      // when/how to sow, in a short phrase
  "spacing": string | null,        // spacing guidance if printed
  "notes": string | null           // anything else useful, brief
}
If you cannot read it, set readable=false and leave the rest null.`;

async function scanSeedPacket(imageDataUrl) {
  if (!isConfigured()) {
    throw Object.assign(new Error('Assistant not configured'), { status: 503 });
  }
  const q = 'Extract the growing facts from this seed packet.';
  const raw =
    PROVIDER === 'ollama'
      ? await callOllama(SEED_PACKET_PROMPT, q, imageDataUrl)
      : await callOpenRouter(SEED_PACKET_PROMPT, q, imageDataUrl);
  const parsed = extractJson(raw);
  if (!parsed) return { readable: false, raw: raw?.slice(0, 200) || '' };
  return {
    readable: parsed.readable !== false,
    plantName: parsed.plantName || null,
    variety: parsed.variety || null,
    daysToMaturity: typeof parsed.daysToMaturity === 'number' ? parsed.daysToMaturity : null,
    sowTiming: parsed.sowTiming || null,
    spacing: parsed.spacing || null,
    notes: parsed.notes || null,
  };
}

module.exports = { isConfigured, status, ask, scanSeedPacket, APP_CAPABILITIES, MODEL, PROVIDER };
