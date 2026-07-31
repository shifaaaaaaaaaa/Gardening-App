let projectJwks = null;

function getSupabaseUrl() {
  return (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
}

function bearerToken(req) {
  const match = req.get('authorization')?.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || null;
}

async function verifyAccessToken(token) {
  const supabaseUrl = getSupabaseUrl();
  if (!supabaseUrl) {
    const error = new Error('SUPABASE_URL is not configured');
    error.status = 503;
    throw error;
  }

  const { createRemoteJWKSet, jwtVerify } = await import('jose');
  if (!projectJwks) {
    projectJwks = createRemoteJWKSet(
      new URL(`${supabaseUrl}/auth/v1/.well-known/jwks.json`)
    );
  }

  const { payload } = await jwtVerify(token, projectJwks, {
    issuer: `${supabaseUrl}/auth/v1`,
    audience: 'authenticated',
  });
  if (!payload.sub) throw new Error('Token has no subject claim');
  return payload;
}

async function requireAuth(req, res, next) {
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  try {
    const claims = await verifyAccessToken(token);
    req.auth = {
      userId: claims.sub,
      email: claims.email || null,
      role: claims.role || null,
      claims,
    };
    return next();
  } catch (error) {
    const status = error.status || 401;
    return res.status(status).json({
      error: status === 503 ? 'Authentication is not configured' : 'Invalid or expired access token',
    });
  }
}

module.exports = { bearerToken, requireAuth, verifyAccessToken };
