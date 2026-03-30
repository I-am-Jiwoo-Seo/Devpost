import type { NextResponse } from "next/server";
import type { ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies";

const GOOGLE_STATE_COOKIE = "altermind_google_oauth_state";
const GOOGLE_RETURN_TO_COOKIE = "altermind_google_oauth_return_to";
const GOOGLE_PERMISSIONS_COOKIE = "altermind_google_oauth_permissions";

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function cookieOptions(maxAgeSeconds?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProduction(),
    path: "/",
    ...(typeof maxAgeSeconds === "number" ? { maxAge: maxAgeSeconds } : {}),
  };
}

export function setGoogleOAuthState(
  response: NextResponse,
  input: {
    state: string;
    returnTo: string;
    permissions: string[];
  }
): void {
  response.cookies.set(GOOGLE_STATE_COOKIE, input.state, cookieOptions(60 * 10));
  response.cookies.set(
    GOOGLE_RETURN_TO_COOKIE,
    input.returnTo,
    cookieOptions(60 * 10)
  );
  response.cookies.set(
    GOOGLE_PERMISSIONS_COOKIE,
    input.permissions.join(","),
    cookieOptions(60 * 10)
  );
}

export function readGoogleOAuthState(
  cookieStore: Pick<ReadonlyRequestCookies, "get">
): {
  state: string | null;
  returnTo: string;
  permissions: string[];
} {
  const state = cookieStore.get(GOOGLE_STATE_COOKIE)?.value ?? null;
  const returnTo = cookieStore.get(GOOGLE_RETURN_TO_COOKIE)?.value ?? "/boards";
  const permissions =
    cookieStore
      .get(GOOGLE_PERMISSIONS_COOKIE)
      ?.value.split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];

  return {
    state,
    returnTo: returnTo.startsWith("/") ? returnTo : "/boards",
    permissions,
  };
}

export function clearGoogleOAuthState(response: NextResponse): void {
  response.cookies.set(GOOGLE_STATE_COOKIE, "", cookieOptions(0));
  response.cookies.set(GOOGLE_RETURN_TO_COOKIE, "", cookieOptions(0));
  response.cookies.set(GOOGLE_PERMISSIONS_COOKIE, "", cookieOptions(0));
}
