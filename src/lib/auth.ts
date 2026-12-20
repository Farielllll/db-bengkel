import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { RoleName } from "@prisma/client";

export const SESSION_COOKIE_NAME = "bengkel_session";

export interface SessionUser {
  userId: number;
  email: string;
  namaLengkap: string;
  role: RoleName;
  mekanikId?: number | null;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Environment variable JWT_SECRET wajib diisi di lingkungan produksi."
      );
    }
    return new TextEncoder().encode(
      "dev-secret-bengkel-faye-ubah-di-produksi-32chars"
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionUser): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "number" ||
      typeof payload.email !== "string" ||
      typeof payload.namaLengkap !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      namaLengkap: payload.namaLengkap,
      role: payload.role as RoleName,
      mekanikId:
        typeof payload.mekanikId === "number" ? payload.mekanikId : null,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireApiAuth(allowedRoles?: RoleName[]): Promise<
  | { user: SessionUser; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengakses fitur ini." },
        { status: 403 }
      ),
    };
  }
  return { user };
}
