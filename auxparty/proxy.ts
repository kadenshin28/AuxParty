// proxy.ts  (project root, same level as the app/ folder)
// Keeps you signed in: when the 1-hour Spotify access token cookie is gone,
// this quietly gets a new one using the long-lived refresh token.
import { NextResponse, type NextRequest } from "next/server";

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function proxy(request: NextRequest) {
  const access = request.cookies.get("spotify_access_token")?.value;
  const refresh = request.cookies.get("spotify_refresh_token")?.value;
  const path = request.nextUrl.pathname;

  // Nothing to do: still valid, never connected, or in the middle of sign-in
  if (
    access ||
    !refresh ||
    path.startsWith("/api/spotify/login") ||
    path.startsWith("/api/spotify/callback")
  ) {
    return NextResponse.next();
  }

  const basic = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");

  let tokens: {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
  };

  try {
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refresh,
      }),
    });

    if (!res.ok) {
      // Refresh token was revoked or is invalid: they must connect again
      console.error("Spotify token refresh failed:", res.status);
      const out = NextResponse.next();
      out.cookies.delete("spotify_refresh_token");
      return out;
    }

    tokens = await res.json();
  } catch (err) {
    console.error("Spotify token refresh error:", err);
    return NextResponse.next();
  }

  // Let this same request's pages and routes see the new token...
  request.cookies.set("spotify_access_token", tokens.access_token);
  const headers = new Headers(request.headers);
  headers.set("cookie", request.cookies.toString());

  const response = NextResponse.next({ request: { headers } });

  // ...and save it in the browser for the next requests
  response.cookies.set("spotify_access_token", tokens.access_token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: tokens.expires_in,
    path: "/",
  });

  // Re-set the refresh cookie each time so you stay signed in as long as you
  // keep using the app (Spotify may or may not send a new one)
  response.cookies.set("spotify_refresh_token", tokens.refresh_token ?? refresh, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: ONE_YEAR,
    path: "/",
  });

  return response;
}

export const config = {
  // Skip static files and images
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)"],
};
