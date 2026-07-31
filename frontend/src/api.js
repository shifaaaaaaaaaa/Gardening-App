import { supabase } from './supabase';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

// Local development keeps the existing Express default. Production builds set
// VITE_API_BASE_URL to the deployed backend origin (without a trailing slash).
const API = (configuredBaseUrl || 'http://localhost:3001').replace(/\/$/, '');

let authFetchInstalled = false;
let localSignOutInProgress = false;

// Existing views use the browser Fetch API directly. Install one narrowly
// scoped wrapper that adds the current Supabase access token only to this API;
// requests to Supabase and other services remain untouched.
export function installAuthenticatedFetch() {
  if (authFetchInstalled || typeof window === 'undefined') return;
  authFetchInstalled = true;
  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input?.url;
    if (!url?.startsWith(API) || !supabase) return nativeFetch(input, init);

    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return nativeFetch(input, init);

    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
    headers.set('Authorization', `Bearer ${token}`);
    const response = await nativeFetch(input, { ...init, headers });

    // A backend 401 means this session can no longer authorize data access.
    // Clear only the local browser session so AuthGate returns to sign-in; this
    // avoids leaving feature screens to misread an auth error as garden data.
    if (response.status === 401 && !localSignOutInProgress) {
      localSignOutInProgress = true;
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } finally {
        localSignOutInProgress = false;
      }
    }
    return response;
  };
}

export default API;
