import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontendEnv = fs.readFileSync(path.join(root, 'frontend', '.env.local'), 'utf8');

function envValue(name) {
  const match = frontendEnv.match(new RegExp(`^${name}=(.*)$`, 'm'));
  return match?.[1]?.trim().replace(/^['"]|['"]$/g, '');
}

const supabaseUrl = envValue('VITE_SUPABASE_URL');
const publishableKey = envValue('VITE_SUPABASE_PUBLISHABLE_KEY');
const apiBase = (envValue('VITE_API_BASE_URL') || 'http://localhost:3001').replace(/\/$/, '');

const stdin = await new Promise((resolve) => {
  let value = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => { value += chunk; });
  process.stdin.on('end', () => resolve(value));
});
const [emailA, passwordA, emailB, passwordB] = stdin.split(/\r?\n/);

if (!supabaseUrl || !publishableKey) throw new Error('Supabase frontend configuration is missing.');
if (!emailA || !passwordA || !emailB || !passwordB) throw new Error('Two complete account credentials are required.');
if (emailA.trim().toLowerCase() === emailB.trim().toLowerCase()) {
  throw new Error('The collaboration check requires two different accounts.');
}

async function signIn(label, email, password) {
  const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const body = await response.json();
  if (!response.ok || !body.access_token) {
    throw new Error(`${label} could not sign in. Confirm its email address and password.`);
  }
  return body.access_token;
}

async function api(token, route, options = {}) {
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${apiBase}${route}`, { ...options, headers });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = null; }
  return { response, body };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

let tokenA;
let tokenB;
let garden;

try {
  const ready = await fetch(`${apiBase}/api/ready`);
  assert(ready.ok, 'The local backend is not ready. Start the app and try again.');

  [tokenA, tokenB] = await Promise.all([
    signIn('Account A', emailA, passwordA),
    signIn('Account B', emailB, passwordB),
  ]);

  const marker = randomUUID().slice(0, 8);
  const created = await api(tokenA, '/api/gardens', {
    method: 'POST',
    body: JSON.stringify({ name: `Collaboration ${marker}`, context: 'small-plot', zone: '6b' }),
  });
  assert(created.response.status === 201, 'Owner could not create the collaboration test garden.');
  garden = created.body;

  const beforeInvite = await api(tokenB, `/api/gardens/${garden.id}`);
  assert(beforeInvite.response.status === 404, 'Uninvited account could access the owner garden.');

  const createdInvite = await api(tokenA, `/api/gardens/${garden.id}/invites`, { method: 'POST' });
  assert(createdInvite.response.status === 201 && createdInvite.body.token, 'Owner could not create an invitation.');

  const preview = await api(tokenB, `/api/invites/${createdInvite.body.token}`);
  assert(preview.response.ok && preview.body.garden.id === garden.id, 'Invite preview did not identify the garden.');

  const accepted = await api(tokenB, `/api/invites/${createdInvite.body.token}/accept`, { method: 'POST' });
  assert(accepted.response.ok && accepted.body.role === 'editor', 'Second account could not accept the invitation.');

  const secondAcceptance = await api(tokenB, `/api/invites/${createdInvite.body.token}/accept`, { method: 'POST' });
  assert(secondAcceptance.response.status === 404, 'A single-use invitation could be accepted twice.');

  const collaboratorList = await api(tokenB, '/api/gardens');
  const sharedGarden = collaboratorList.body?.find((row) => row.id === garden.id);
  assert(sharedGarden?.access?.role === 'editor', 'Accepted garden did not appear as an editor garden.');
  assert(sharedGarden.shareToken === null, 'Collaborator could see the owner-only public share token.');

  const bed = await api(tokenB, `/api/gardens/${garden.id}/beds`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Collaboration bed', lengthCm: 240, widthCm: 120 }),
  });
  assert(bed.response.status === 201, 'Editor could not add a bed.');

  const ownerView = await api(tokenA, `/api/gardens/${garden.id}`);
  assert(ownerView.body?.beds?.some((row) => row.id === bed.body.id), 'Owner could not see the editor change.');

  const editorShareAttempt = await api(tokenB, `/api/gardens/${garden.id}/share`, { method: 'POST' });
  assert(editorShareAttempt.response.status === 404, 'Editor could create an owner-only public link.');
  const editorInviteAttempt = await api(tokenB, `/api/gardens/${garden.id}/invites`, { method: 'POST' });
  assert(editorInviteAttempt.response.status === 404, 'Editor could invite another collaborator.');
  const editorDeleteAttempt = await api(tokenB, `/api/gardens/${garden.id}`, { method: 'DELETE' });
  assert(editorDeleteAttempt.response.status === 404, 'Editor could delete the owner garden.');

  const collaboration = await api(tokenA, `/api/gardens/${garden.id}/collaboration`);
  const member = collaboration.body?.members?.find((row) => row.email?.toLowerCase() === emailB.trim().toLowerCase());
  assert(collaboration.response.ok && member, 'Owner could not see the accepted collaborator.');

  const removed = await api(tokenA, `/api/gardens/${garden.id}/members/${member.id}`, { method: 'DELETE' });
  assert(removed.response.ok, 'Owner could not revoke collaborator access.');

  const afterRevoke = await api(tokenB, `/api/gardens/${garden.id}`);
  assert(afterRevoke.response.status === 404, 'Revoked collaborator retained direct garden access.');
  const editAfterRevoke = await api(tokenB, `/api/beds/${bed.body.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name: 'Should not work' }),
  });
  assert(editAfterRevoke.response.status === 404, 'Revoked collaborator retained child-record access.');

  console.log('PASS: invite, editor access, owner-only controls, and revocation all work.');
} finally {
  if (tokenA && garden?.id) {
    await api(tokenA, `/api/gardens/${garden.id}`, { method: 'DELETE' }).catch(() => {});
  }
}
