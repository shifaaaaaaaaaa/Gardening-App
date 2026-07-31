function normalizeOrigin(origin) {
  return origin.trim().replace(/\/$/, '');
}

function createCorsOriginChecker(origins) {
  const allowed = new Set(origins.map(normalizeOrigin).filter(Boolean));

  return (origin, callback) => {
    // Requests without an Origin header are server-to-server or same-origin.
    if (!origin || allowed.has(normalizeOrigin(origin))) {
      return callback(null, true);
    }

    const error = new Error('Origin is not allowed by CORS');
    error.code = 'CORS_ORIGIN_DENIED';
    error.status = 403;
    return callback(error);
  };
}

module.exports = { createCorsOriginChecker, normalizeOrigin };
