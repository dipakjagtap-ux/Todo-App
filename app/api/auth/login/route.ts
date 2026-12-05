import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ATTEMPTS_COOKIE_NAME,
  checkAttemptLockout,
  createSessionToken,
  getAttemptsCookieOptions,
  getSessionCookieOptions,
  INVALID_CREDENTIALS_ERROR,
  recordFailedLoginAttempt,
  resetLoginAttempts,
  TOO_MANY_ATTEMPTS_ERROR,
  verifyCredentials,
} from "@/lib/auth";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const attemptToken = cookieStore.get(ATTEMPTS_COOKIE_NAME)?.value;

  if (checkAttemptLockout(attemptToken)) {
    return NextResponse.json(
      { error: TOO_MANY_ATTEMPTS_ERROR, locked: true },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const username =
    typeof body === "object" && body !== null && "username" in body
      ? (body as { username: unknown }).username
      : undefined;
  const password =
    typeof body === "object" && body !== null && "password" in body
      ? (body as { password: unknown }).password
      : undefined;

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    username.trim().length === 0 ||
    password.length === 0
  ) {
    return NextResponse.json(
      { error: "Username and password are required." },
      { status: 400 }
    );
  }

  if (!verifyCredentials(username, password)) {
    const { attemptToken: nextAttemptToken, locked } =
      recordFailedLoginAttempt(attemptToken);

    const response = NextResponse.json(
      { error: INVALID_CREDENTIALS_ERROR, locked },
      { status: 401 }
    );
    response.cookies.set({
      ...getAttemptsCookieOptions(request),
      value: nextAttemptToken,
    });
    return response;
  }

  resetLoginAttempts(attemptToken);
  const token = createSessionToken(username.trim());
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set({
    ...getSessionCookieOptions(request),
    value: token,
  });
  response.cookies.set({
    ...getAttemptsCookieOptions(request),
    value: "",
    maxAge: 0,
  });

  return response;
}
