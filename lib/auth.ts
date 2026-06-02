import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";

// ─── JWT Configuration ────────────────────────────────────────────────────────
const JWT_COOKIE_NAME = "admin_token";
const JWT_EXPIRY = "24h";
const ALGORITHM = "HS256";

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET must be set and at least 32 characters long"
    );
  }
  return new TextEncoder().encode(secret);
}

// ─── Payload ──────────────────────────────────────────────────────────────────
export interface AdminJwtPayload extends JWTPayload {
  adminId: string;
  username: string;
}

// ─── Sign ─────────────────────────────────────────────────────────────────────
export async function signAdminToken(payload: {
  adminId: string;
  username: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(getSecret());
}

// ─── Verify ───────────────────────────────────────────────────────────────────
export async function verifyAdminToken(
  token: string
): Promise<AdminJwtPayload> {
  const { payload } = await jwtVerify(token, getSecret(), {
    algorithms: [ALGORITHM],
  });
  return payload as AdminJwtPayload;
}

// ─── Set httpOnly Cookie ──────────────────────────────────────────────────────
export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(JWT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 24, // 24 hours in seconds
    path: "/",
  });
}

// ─── Clear Cookie ─────────────────────────────────────────────────────────────
export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(JWT_COOKIE_NAME);
}

// ─── Extract & Verify from Request Cookie ─────────────────────────────────────
export async function getAdminFromCookie(): Promise<AdminJwtPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(JWT_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifyAdminToken(token);
  } catch {
    return null;
  }
}

// ─── Guard Helper (use in route handlers) ─────────────────────────────────────
export async function requireAdmin(): Promise<AdminJwtPayload> {
  const admin = await getAdminFromCookie();
  if (!admin) {
    throw new Error("UNAUTHORIZED");
  }
  return admin;
}
