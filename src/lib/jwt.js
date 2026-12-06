import { SignJWT, jwtVerify } from 'jose';

// File ini hanya memakai `jose` sehingga aman dipakai di middleware (Edge).

export const SESSION_COOKIE = 'pustakaid_session';
export const SESSION_SECONDS = 60 * 60 * 8; // 8 jam

function getKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET belum diatur atau kurang dari 16 karakter.');
    }
    return new TextEncoder().encode('kunci-pengembangan-lokal-jangan-dipakai-di-produksi');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(user) {
  return new SignJWT({ role: user.role, name: user.name, identifier: user.identifier })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(getKey());
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, getKey());
    return {
      id: Number(payload.sub),
      role: payload.role,
      name: payload.name,
      identifier: payload.identifier,
    };
  } catch {
    return null;
  }
}
