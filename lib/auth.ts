import crypto from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import {
  INVALID_CREDENTIALS_ERROR,
  TOO_MANY_ATTEMPTS_ERROR,
} from "@/lib/constants";

export { INVALID_CREDENTIALS_ERROR, TOO_MANY_ATTEMPTS_ERROR };

export const SESSION_COOKIE_NAME = "todo_session";
export const ATTEMPTS_COOKIE_NAME = "todo_login_attempts";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
export const MAX_FAILED_LOGIN_ATTEMPTS = 3;
export const LOCKOUT_DURATION_MS = 60 * 1000;

const VALID_USERNAME =
  process.env.TODO_APP_USERNAME ?? process.env.AUTH_USERNAME ?? "9922089470";
const VALID_PASSWORD =
  process.env.TODO_APP_PASSWORD ?? process.env.AUTH_PASSWORD ?? "123456";
const SESSION_SECRET =
  process.env.AUTH_SECRET ?? "todo-app-local-session-secret";

interface AttemptRecord {
  failures: number;
  lockedUntil: number | null;
}

const globalForAuth = globalThis as typeof globalThis & {
  __loginAttempts?: Map<string, AttemptRecord>;
};

function getAttemptStore(): Map<string, AttemptRecord> {
  if (!globalForAuth.__loginAttempts) {
    globalForAuth.__loginAttempts = new Map<string, AttemptRecord>();
  }
  return globalForAuth.__loginAttempts;
}

function safeCompare(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function verifyCredentials(username: string, password: string): boolean {
  return (
    safeCompare(username.trim(), VALID_USERNAME) &&
    safeCompare(password, VALID_PASSWORD)
  );
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
}

function encodeSignedData(data: Record<string, unknown>): string {
  const payload = Buffer.from(JSON.stringify(data), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(payload);
  return `${payload}.${signature}`;
}

function decodeSignedData<T>(token: string | undefined): T | null {
  if (!token) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [payload, signature] = parts;
  const expectedSignature = signPayload(payload);
  if (!safeCompare(signature, expectedSignature)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function createSessionToken(username: string): string {
  const exp = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  return encodeSignedData({ username, exp });
}

export function verifySessionToken(token: string | undefined): boolean {
  const decoded = decodeSignedData<{ username?: unknown; exp?: unknown }>(
    token
  );
  if (!decoded) {
    return false;
  }

  return (
    typeof decoded.username === "string" &&
    safeCompare(decoded.username, VALID_USERNAME) &&
    typeof decoded.exp === "number" &&
    decoded.exp > Date.now()
  );
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  await io();
  return verifySessionToken(token);
}

function buildCookieOptions(request: Request, name: string, maxAge: number) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" || new URL(request.url).protocol === "https:";

  return {
    name,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge,
  };
}

export function getSessionCookieOptions(request: Request) {
  return buildCookieOptions(
    request,
    SESSION_COOKIE_NAME,
    SESSION_MAX_AGE_SECONDS
  );
}

export function getAttemptsCookieOptions(request: Request) {
  return buildCookieOptions(
    request,
    ATTEMPTS_COOKIE_NAME,
    Math.ceil(LOCKOUT_DURATION_MS / 1000) + 60
  );
}

function getAttemptStateFromToken(token: string | undefined): {
  sid: string;
  record: AttemptRecord;
} | null {
  const decoded = decodeSignedData<{ sid?: unknown }>(token);
  if (!decoded || typeof decoded.sid !== "string") {
    return null;
  }

  const store = getAttemptStore();
  const record = store.get(decoded.sid);
  if (!record) {
    return null;
  }

  if (record.lockedUntil !== null && record.lockedUntil <= Date.now()) {
    store.delete(decoded.sid);
    return null;
  }

  return { sid: decoded.sid, record };
}

export function checkAttemptLockout(token: string | undefined): boolean {
  const state = getAttemptStateFromToken(token);
  return Boolean(
    state?.record.lockedUntil && state.record.lockedUntil > Date.now()
  );
}

export async function isLoginLocked(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ATTEMPTS_COOKIE_NAME)?.value;
  await io();
  return checkAttemptLockout(token);
}

export function recordFailedLoginAttempt(token: string | undefined): {
  attemptToken: string;
  locked: boolean;
} {
  const store = getAttemptStore();
  const existing = getAttemptStateFromToken(token);
  const sid = existing?.sid ?? crypto.randomUUID();
  const nextFailures = (existing?.record.failures ?? 0) + 1;
  const locked = nextFailures >= MAX_FAILED_LOGIN_ATTEMPTS;

  store.set(sid, {
    failures: nextFailures,
    lockedUntil: locked ? Date.now() + LOCKOUT_DURATION_MS : null,
  });

  return {
    attemptToken: encodeSignedData({ sid }),
    locked,
  };
}

export function resetLoginAttempts(token: string | undefined): void {
  const decoded = decodeSignedData<{ sid?: unknown }>(token);
  if (decoded && typeof decoded.sid === "string") {
    getAttemptStore().delete(decoded.sid);
  }
}
