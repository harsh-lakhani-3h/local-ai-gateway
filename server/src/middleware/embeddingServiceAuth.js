/**
 * Internal read-only route for Python to fetch embedding route JSON.
 *
 * - If EMBEDDING_SERVICE_SECRET is set (non-empty): require matching X-Embedding-Service-Secret.
 * - If unset/empty: allow any caller (local dev). For Docker / shared networks, set the secret on Node and Python.
 */
module.exports = function embeddingServiceAuth(req, res, next) {
  const secret = (process.env.EMBEDDING_SERVICE_SECRET || '').trim();
  const header = req.headers['x-embedding-service-secret'];

  if (secret && header !== secret) {
    return res.status(401).json({ message: 'Invalid or missing X-Embedding-Service-Secret' });
  }

  next();
};
