// Rate limiter for the Garden Assistant (the AI agent).
//
// Why this exists: the assistant calls an open-source vision/chat model
// through a free-tier API (OpenRouter by default). Free tiers have real
// quotas, and image requests are the expensive kind. Two ceilings protect
// us, mirroring the in-memory caching the rest of the app already uses
// (see weather.js) — no database, no extra dependency:
//
//   1. PER-USER (or per-IP) DAILY cap  — one gardener can't drain the day's
//      quota. Resets at local midnight-ish (a rolling 24h window).
//   2. GLOBAL HOURLY ceiling           — protects the shared free-tier quota
//      across everyone, so a burst can't blow the whole budget at once.
//
// Both counters live in memory, so they reset when the server restarts.
// For a hobby app that's the right trade-off: simple, dependency-free, and
// the only cost of a restart is that the counters forgive early. If this
// ever needs to survive restarts or run across multiple servers, swap the
// Maps for a small table or Redis — the checkLimit() contract stays the same.

// Defaults are overridable via environment variables so they can be tuned
// without code changes (e.g. on a deployed server).
const PER_USER_PER_DAY = Number(process.env.ASSISTANT_PER_USER_PER_DAY) || 15;
const GLOBAL_PER_HOUR = Number(process.env.ASSISTANT_GLOBAL_PER_HOUR) || 120;

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

// key -> { count, windowStart }
const userHits = new Map();
let globalWindow = { count: 0, windowStart: Date.now() };

// Drop stale per-user entries occasionally so the Map can't grow forever.
function sweep(now) {
  for (const [key, rec] of userHits) {
    if (now - rec.windowStart >= DAY_MS) userHits.delete(key);
  }
}

// Look at the limits WITHOUT consuming one. Returns the same shape as
// consume() so a caller can preflight (e.g. to show "3 left today").
function peek(userKey, now = Date.now()) {
  const u = userHits.get(userKey);
  const userCount = u && now - u.windowStart < DAY_MS ? u.count : 0;
  const gCount = now - globalWindow.windowStart < HOUR_MS ? globalWindow.count : 0;
  return {
    allowed: userCount < PER_USER_PER_DAY && gCount < GLOBAL_PER_HOUR,
    userRemaining: Math.max(0, PER_USER_PER_DAY - userCount),
    userLimit: PER_USER_PER_DAY,
    globalRemaining: Math.max(0, GLOBAL_PER_HOUR - gCount),
    globalLimit: GLOBAL_PER_HOUR,
    userResetMs: u ? Math.max(0, DAY_MS - (now - u.windowStart)) : DAY_MS,
    globalResetMs: Math.max(0, HOUR_MS - (now - globalWindow.windowStart)),
  };
}

// Try to consume one unit of quota for this user. If allowed, both counters
// are incremented and { allowed: true, ... } is returned. If blocked, no
// counter moves and { allowed: false, reason, retryAfterMs, ... } comes back.
function consume(userKey, now = Date.now()) {
  sweep(now);

  // Roll the global hourly window if it has expired.
  if (now - globalWindow.windowStart >= HOUR_MS) {
    globalWindow = { count: 0, windowStart: now };
  }
  // Roll this user's daily window if it has expired.
  let u = userHits.get(userKey);
  if (!u || now - u.windowStart >= DAY_MS) {
    u = { count: 0, windowStart: now };
    userHits.set(userKey, u);
  }

  const state = peek(userKey, now);

  if (u.count >= PER_USER_PER_DAY) {
    return {
      ...state,
      allowed: false,
      reason: 'daily',
      retryAfterMs: state.userResetMs,
      message: `You've used all ${PER_USER_PER_DAY} assistant questions for today. Try again in about ${Math.ceil(state.userResetMs / HOUR_MS)} hour(s).`,
    };
  }
  if (globalWindow.count >= GLOBAL_PER_HOUR) {
    return {
      ...state,
      allowed: false,
      reason: 'global',
      retryAfterMs: state.globalResetMs,
      message: `The assistant is busy right now (hourly limit reached). Please try again in about ${Math.ceil(state.globalResetMs / 60000)} minute(s).`,
    };
  }

  // Allowed — consume one from each counter.
  u.count += 1;
  globalWindow.count += 1;
  return { ...peek(userKey, now), allowed: true };
}

module.exports = { consume, peek, PER_USER_PER_DAY, GLOBAL_PER_HOUR };
