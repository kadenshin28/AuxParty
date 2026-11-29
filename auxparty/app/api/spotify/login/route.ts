// app/api/spotify/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

export async function GET(req: NextRequest) {
  const base = new URL(process.env.SPOTIFY_REDIRECT_URI!).origin;
  const baseHost = new URL(base).host; // e.g. 127.0.0.1:3000

  // Use the real Host header (req.nextUrl.origin can report localhost in dev).
  // The "redirected" param guarantees we bounce at most once, so no loop.
  const requestHost = req.headers.get("host");
  const alreadyBounced = req.nextUrl.searchParams.has("redirected");

  if (requestHost && requestHost !== baseHost && !alreadyBounced) {
    return NextResponse.redirect(
      new URL("/api/spotify/login?redirected=1", base)
    );
  }

  const state = randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.SPOTIFY_CLIENT_ID!,
    scope:
      "user-read-currently-playing user-read-playback-state user-read-recently-played user-library-read user-top-read", 
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI!,
    state,
  });

  const res = NextResponse.redirect(
    `https://accounts.spotify.com/authorize?${params}`
  );
  res.cookies.set("spotify_state", state, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return res;
}
