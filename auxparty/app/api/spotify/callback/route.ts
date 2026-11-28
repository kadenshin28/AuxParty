import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get("spotify_state")?.value;

  if (!code || !state || state !== savedState) {
    return NextResponse.redirect(new URL("/setup?error=spotify", req.url));
  }

  const basic = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: process.env.SPOTIFY_REDIRECT_URI!,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/setup?error=spotify", req.url));
  }

  const tokens = await tokenRes.json();

  const res = NextResponse.redirect(new URL("/feed", req.url));
  res.cookies.set("spotify_access_token", tokens.access_token, {
    httpOnly: true,
    maxAge: tokens.expires_in,
    path: "/",
  });
  res.cookies.set("spotify_refresh_token", tokens.refresh_token, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  res.cookies.delete("spotify_state");
  return res;
}