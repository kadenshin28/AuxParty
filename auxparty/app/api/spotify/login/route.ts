import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

export async function GET(req: NextRequest) {
  const base = new URL(process.env.SPOTIFY_REDIRECT_URI!).origin;

  // Start the flow on the same address Spotify will send us back to
  if (req.nextUrl.origin !== base) {
    return NextResponse.redirect(new URL("/api/spotify/login", base));
  }

  const state = randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.SPOTIFY_CLIENT_ID!,
    scope:
      "user-read-currently-playing user-read-playback-state user-read-recently-played",
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI!,
    state,
  });

  const res = NextResponse.redirect(
    `https://accounts.spotify.com/authorize?${params}`
  );
  res.cookies.set("spotify_state", state, {
    httpOnly: true,
    maxAge: 600,
    path: "/",
  });
  return res;
}