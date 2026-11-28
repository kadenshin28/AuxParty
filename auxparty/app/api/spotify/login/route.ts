import { NextResponse } from "next/server";
import { randomBytes } from "crypto";

export async function GET() {
  const state = randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.SPOTIFY_CLIENT_ID!,
    scope: "user-read-currently-playing user-read-playback-state",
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