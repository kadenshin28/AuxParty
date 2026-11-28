// app/api/explore/for-you/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getJson, mapTrack, type Track } from "@/lib/deezer";

const DEEZER = "https://api.deezer.com";

// Artist names from the user's Spotify recently played (most recent first)
async function getSeedArtists(token: string): Promise<string[]> {
  try {
    const res = await fetch(
      "https://api.spotify.com/v1/me/player/recently-played?limit=30",
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
    );
    if (!res.ok) return [];

    const json = await res.json();
    const names: string[] = (json.items ?? [])
      .map((i: any) => i?.track?.artists?.[0]?.name)
      .filter(Boolean);

    return [...new Set(names)];
  } catch {
    return [];
  }
}

async function fallbackTracks(): Promise<Track[]> {
  // Chart positions 11-30, so it doesn't just repeat the Popular tab
  const chart = await getJson<{ data?: any[] }>(
    `${DEEZER}/chart/0/tracks?index=10&limit=20`
  );
  return (chart?.data ?? []).map(mapTrack);
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get("spotify_access_token")?.value;
  const heardArtists = token ? await getSeedArtists(token) : [];

  if (heardArtists.length === 0) {
    return NextResponse.json({
      personalized: false,
      tracks: await fallbackTracks(),
    });
  }

  const heard = new Set(heardArtists.map((a) => a.toLowerCase()));
  const seeds = heardArtists.slice(0, 4);

  // For each seed: find the artist on Deezer -> related artists -> their top tracks
  const perSeed = await Promise.all(
    seeds.map(async (seed) => {
      const found = await getJson<{ data?: { id: number }[] }>(
        `${DEEZER}/search/artist?q=${encodeURIComponent(seed)}&limit=1`
      );
      const artistId = found?.data?.[0]?.id;
      if (!artistId) return [] as Track[];

      const related = await getJson<{ data?: { id: number; name: string }[] }>(
        `${DEEZER}/artist/${artistId}/related?limit=8`
      );

      const picks = (related?.data ?? [])
        .filter((a) => !heard.has(a.name.toLowerCase()))
        .slice(0, 4);

      const tops = await Promise.all(
        picks.map((a) =>
          getJson<{ data?: any[] }>(`${DEEZER}/artist/${a.id}/top?limit=2`)
        )
      );

      return tops.flatMap((t) => (t?.data ?? []).map(mapTrack));
    })
  );

  // Interleave seeds so results are mixed, then de-dupe
  const seen = new Set<string>();
  const tracks: Track[] = [];
  const longest = Math.max(...perSeed.map((l) => l.length), 0);

  for (let i = 0; i < longest; i++) {
    for (const list of perSeed) {
      const t = list[i];
      if (t && !seen.has(t.id)) {
        seen.add(t.id);
        tracks.push(t);
      }
    }
  }

  if (tracks.length < 8) {
    return NextResponse.json({
      personalized: false,
      tracks: await fallbackTracks(),
    });
  }

  return NextResponse.json({ personalized: true, tracks: tracks.slice(0, 25) });
}
