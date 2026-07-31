const { createCorsOriginChecker, normalizeOrigin } = require('./cors');

function check(checker, origin) {
  return new Promise((resolve) => checker(origin, (error, allowed) => resolve({ error, allowed })));
}

describe('CORS origin checking', () => {
  it('normalizes trailing slashes', () => {
    expect(normalizeOrigin('https://garden.example/')).toBe('https://garden.example');
  });

  it('allows configured, same-origin, and server-to-server requests', async () => {
    const checker = createCorsOriginChecker([
      'http://localhost:5173/',
      'http://127.0.0.1:5173',
      'https://garden.example',
    ]);

    await expect(check(checker, 'http://localhost:5173')).resolves.toEqual({ error: null, allowed: true });
    await expect(check(checker, 'http://127.0.0.1:5173')).resolves.toEqual({ error: null, allowed: true });
    await expect(check(checker, 'https://garden.example/')).resolves.toEqual({ error: null, allowed: true });
    await expect(check(checker, undefined)).resolves.toEqual({ error: null, allowed: true });
  });

  it('rejects unconfigured browser origins with a safe 403 error', async () => {
    const checker = createCorsOriginChecker(['http://localhost:5173']);
    const result = await check(checker, 'https://malicious.example');

    expect(result.allowed).toBeUndefined();
    expect(result.error).toMatchObject({
      code: 'CORS_ORIGIN_DENIED',
      status: 403,
      message: 'Origin is not allowed by CORS',
    });
  });
});
