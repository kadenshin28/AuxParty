import { NextRequest, NextResponse } from "next/server";

type SpotifyItem = {
  played_at: string;
  track: {
    id: string;
    name: string;
    artists: { name: string }[];
    album?: { images?: { url: string }[] };
  };
};

export async function GET(req: NextRequest) {
  const token = req.cookies.get("spotify_access_token")?.value;

  if (!token) {
    return NextResponse.json({ error: "not_connected" }, { status: 401 });
  }

  const res = await fetch(
    "https://api.spotify.com/v1/me/player/recently-played?limit=10",
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );

  // 401 = expired token, 403 = missing scope. Either way, reconnect.
  if (res.status === 401 || res.status === 403) {
    return NextResponse.json({ error: "needs_reconnect" }, { status: 401 });
  }

  if (!res.ok) {
    return NextResponse.json({ error: "spotify_error" }, { status: res.status });
  }

  const data = await res.json();

  const tracks = (data.items ?? []).map((item: SpotifyItem) => ({
    id: `${item.track.id}-${item.played_at}`,
    song: item.track.name,
    artist: item.track.artists.map((a) => a.name).join(", "),
    albumArt: item.track.album?.images?.[1]?.url ?? null,
    playedAt: item.played_at,
  }));

  return NextResponse.json(tracks);
}