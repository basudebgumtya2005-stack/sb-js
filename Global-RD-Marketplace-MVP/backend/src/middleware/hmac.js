const crypto = require('crypto');
// Server-to-server signature: HMAC(secret, `${timestamp}.${rawBody}`).
// The shared secret must never be exposed to browser clients.
function verifyHmac(req, res, next) {
  const timestamp = req.get('x-timestamp');
  const signature = req.get('x-signature');
  if (!timestamp || !signature || Math.abs(Date.now() - Number(timestamp)) > 5 * 60 * 1000)
    return res.status(401).json({ message: 'Missing or stale signature' });
  const body = JSON.stringify(req.body || {});
  const expected = crypto.createHmac('sha256', process.env.HMAC_SECRET)
    .update(`${timestamp}.${body}`).digest('hex');
  const a = Buffer.from(signature, 'hex'), b = Buffer.from(expected, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b))
    return res.status(401).json({ message: 'Invalid request signature' });
  next();
}
module.exports = { verifyHmac };
