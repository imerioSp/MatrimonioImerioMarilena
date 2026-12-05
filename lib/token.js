const crypto = require('crypto');

const SECRET = process.env.AUTH_SECRET || 'dev-secret-change-in-production';
const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

function generateToken(payload) {
  const now = Date.now();
  const body = {
    ...(payload || {}),
    iat: now,
    exp: payload && payload.exp ? payload.exp : now + TOKEN_EXPIRY_MS
  };
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash('sha256').update(SECRET).digest();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(body), 'utf8')),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

async function verifyToken(token) {
  try {
    if (typeof token !== 'string') return false;

    const parts = token.split('.');
    if (parts.length !== 4 || parts[0] !== 'v1') return false;

    const [, ivPart, tagPart, dataPart] = parts;
    if (!ivPart || !tagPart || !dataPart) return false;

    const iv = Buffer.from(ivPart, 'base64url');
    const tag = Buffer.from(tagPart, 'base64url');
    const data = Buffer.from(dataPart, 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || data.length === 0) return false;

    const key = crypto.createHash('sha256').update(SECRET).digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    const payload = JSON.parse(decrypted.toString('utf8'));
    if (payload && payload.exp && payload.exp < Date.now()) return false;

    return payload;
  } catch {
    return false;
  }
}

module.exports = { generateToken, verifyToken };
