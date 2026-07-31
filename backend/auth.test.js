const { bearerToken, requireAuth, verifyAccessToken } = require('./auth');

function request(authorization) {
  return { get: vi.fn(() => authorization) };
}

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

describe('Supabase authentication middleware', () => {
  it('extracts a case-insensitive Bearer token', () => {
    expect(bearerToken(request('bearer abc.def.ghi'))).toBe('abc.def.ghi');
  });

  it('rejects a missing access token', async () => {
    const res = response();
    const next = vi.fn();
    await requireAuth(request(null), res, next);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Authentication required' });
    expect(next).not.toHaveBeenCalled();
  });

  it('fails closed when Supabase is not configured', async () => {
    const oldUrl = process.env.SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    await expect(verifyAccessToken('not-a-token')).rejects.toMatchObject({ status: 503 });
    if (oldUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = oldUrl;
  });
});
