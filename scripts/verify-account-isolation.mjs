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
  throw new Error('The isolation check requires two different accounts.');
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
let gardenA;
let gardenB;

try {
  const ready = await fetch(`${apiBase}/api/ready`);
  assert(ready.ok, 'The local backend is not ready. Start the app and try again.');

  [tokenA, tokenB] = await Promise.all([
    signIn('Account A', emailA, passwordA),
    signIn('Account B', emailB, passwordB),
  ]);

  const [identityA, identityB] = await Promise.all([
    api(tokenA, '/api/auth/me'),
    api(tokenB, '/api/auth/me'),
  ]);
  assert(identityA.response.ok && identityB.response.ok, 'The backend rejected a valid Supabase session.');
  assert(identityA.body.id !== identityB.body.id, 'Supabase returned the same identity for both accounts.');

  const marker = randomUUID().slice(0, 8);
  const createdA = await api(tokenA, '/api/gardens', {
    method: 'POST',
    body: JSON.stringify({ name: `Isolation A ${marker}`, context: 'small-plot', zone: '6b' }),
  });
  assert(createdA.response.status === 201, 'Could not create Account A test garden.');
  gardenA = createdA.body;

  const listFromB = await api(tokenB, '/api/gardens');
  assert(listFromB.response.ok && Array.isArray(listFromB.body), 'Could not list Account B gardens.');
  assert(!listFromB.body.some((garden) => garden.id === gardenA.id), 'Account B could see Account A data.');
  const directAFromB = await api(tokenB, `/api/gardens/${gardenA.id}`);
  assert(directAFromB.response.status === 404, 'Account B could directly access Account A data.');

  const createdB = await api(tokenB, '/api/gardens', {
    method: 'POST',
    body: JSON.stringify({ name: `Isolation B ${marker}`, context: 'balcony', zone: '6b' }),
  });
  assert(createdB.response.status === 201, 'Could not create Account B test garden.');
  gardenB = createdB.body;

  const listFromA = await api(tokenA, '/api/gardens');
  assert(listFromA.response.ok && Array.isArray(listFromA.body), 'Could not list Account A gardens.');
  assert(!listFromA.body.some((garden) => garden.id === gardenB.id), 'Account A could see Account B data.');
  const directBFromA = await api(tokenA, `/api/gardens/${gardenB.id}`);
  assert(directBFromA.response.status === 404, 'Account A could directly access Account B data.');

  console.log('PASS: both accounts are isolated in list and direct-record access.');
} finally {
  const cleanup = [];
  if (tokenA && gardenA?.id) cleanup.push(api(tokenA, `/api/gardens/${gardenA.id}`, { method: 'DELETE' }));
  if (tokenB && gardenB?.id) cleanup.push(api(tokenB, `/api/gardens/${gardenB.id}`, { method: 'DELETE' }));
  await Promise.allSettled(cleanup);
}
