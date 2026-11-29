// app/api/spotify/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import {saveProfile} from "../../../../lib/userStore";
export async function GET(req: NextRequest) {
  const base = new URL(process.env.SPOTIFY_REDIRECT_URI!).origin;

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const spotifyError = req.nextUrl.searchParams.get("error");
  const savedState = req.cookies.get("spotify_state")?.value;

  if (spotifyError) {
    console.error("Spotify authorize error:", spotifyError);
    return NextResponse.redirect(new URL("/setup?error=denied", base));
  }

  if (!code || !state || state !== savedState) {
    console.error("State check failed", {
      hasCode: !!code,
      hasState: !!state,
      hasSavedState: !!savedState,
    });
    return NextResponse.redirect(new URL("/setup?error=state", base));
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
    console.error(
      "Spotify token exchange failed:",
      tokenRes.status,
      await tokenRes.text()
    );
    return NextResponse.redirect(new URL("/setup?error=token", base));
  }

  const tokens = await tokenRes.json();
  let spotifyUserId: string | null = null;

try {
  const headers = { Authorization: `Bearer ${tokens.access_token}` };
  const [meRes, likedRes] = await Promise.all([
    fetch("https://api.spotify.com/v1/me", { headers }),
    fetch("https://api.spotify.com/v1/me/tracks?limit=10", { headers }),
  ]);

  if (meRes.ok) {
    const me = await meRes.json();
    const liked = likedRes.ok ? await likedRes.json() : { items: [] };
    spotifyUserId = me.id;

    await saveProfile({
      id: me.id,
      name: me.display_name ?? me.id,
      avatar: me.images?.[0]?.url ?? null,
      followers: me.followers?.total ?? 0,
      likedSongs: (liked.items ?? []).map((i: any) => ({
        id: i.track.id,
        title: i.track.name,
        artist: i.track.artists.map((a: any) => a.name).join(", "),
        cover: i.track.album?.images?.[1]?.url ?? null,
      })),
    });
  }
} catch (err) {
  // Never block sign-in because the database save failed
  console.error("Profile sync failed:", err);
}
const res = NextResponse.redirect(new URL("/setup?spotify=connected", base));

  res.cookies.set("spotify_access_token", tokens.access_token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: tokens.expires_in,
    path: "/",
  });
  res.cookies.set("spotify_refresh_token", tokens.refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  if (spotifyUserId) {
  res.cookies.set("spotify_user_id", spotifyUserId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
}
  res.cookies.delete("spotify_state");
  return res;
}
