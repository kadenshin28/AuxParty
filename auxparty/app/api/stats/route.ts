import { NextRequest, NextResponse } from "next/server";
import { getJson } from "../../../lib/deezer";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

type RecentItem = {
  played_at: string;
  track: {
    id: string;
    name: string;
    duration_ms: number;
    artists: { id: string; name: string }[];
    album?: { images?: { url: string }[] };
  };
};

type ArtistInfo = {
  name: string;
  genres?: string[];
  images?: { url: string }[];
};

async function spotify<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(`https://api.spotify.com/v1${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      // Shows in your terminal so you can see which call is failing
      console.error(`Spotify ${path} failed with status ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`Spotify ${path} error:`, err);
    return null;
  }
}

// Artist photo + genres from Deezer (no API key needed)
async function deezerExtras(
  name: string
): Promise<{ image: string | null; genres: string[] }> {
  const search = await getJson<{
    data?: {
      id: number;
      name: string;
      picture_big?: string;
      picture_medium?: string;
    }[];
  }>(`https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=5`);

  const list = search?.data ?? [];
  const match =
    list.find((a) => a.name.toLowerCase() === name.toLowerCase()) ?? list[0];
  if (!match) return { image: null, genres: [] };

  // Deezer puts genres on albums, so read a few of this artist's albums
  const albums = await getJson<{ data?: { id: number }[] }>(
    `https://api.deezer.com/artist/${match.id}/albums?limit=3`
  );

  const details = await Promise.all(
    (albums?.data ?? []).map((a) =>
      getJson<{ genres?: { data?: { name: string }[] } }>(
        `https://api.deezer.com/album/${a.id}`
      )
    )
  );

  const counts = new Map<string, number>();
  for (const d of details) {
    for (const g of d?.genres?.data ?? []) {
      counts.set(g.name, (counts.get(g.name) ?? 0) + 1);
    }
  }

  return {
    image: match.picture_big ?? match.picture_medium ?? null,
    genres: [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n),
  };
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get("spotify_access_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "not_connected" }, { status: 401 });
  }

  const [recent, top] = await Promise.all([
    spotify<{ items?: RecentItem[] }>(
      "/me/player/recently-played?limit=50",
      token
    ),
    // Optional backup source for photos and genres (needs "user-top-read")
    spotify<{ items?: ArtistInfo[] }>(
      "/me/top/artists?time_range=short_term&limit=50",
      token
    ),
  ]);

  if (!recent) {
    return NextResponse.json({ error: "unavailable" }, { status: 403 });
  }

  const weekAgo = Date.now() - WEEK_MS;
  const allPlays = recent.items ?? [];
  const plays = allPlays.filter(
    (p) => new Date(p.played_at).getTime() >= weekAgo
  );

  // If all 50 plays fit inside the week, there may be older plays we can't see
  const oldest = allPlays.length
    ? new Date(allPlays[allPlays.length - 1].played_at).getTime()
    : null;
  const limited = allPlays.length >= 50 && oldest !== null && oldest > weekAgo;

  // Backup lookup by artist name
  const topByName = new Map<string, ArtistInfo>();
  for (const a of top?.items ?? []) topByName.set(a.name.toLowerCase(), a);

  // Listening time (full length of each play from the last 7 days)
  const totalMs = plays.reduce((sum, p) => sum + (p.track?.duration_ms ?? 0), 0);

  // Count songs and artists from this week's plays
  const songCounts = new Map<
    string,
    { id: string; title: string; artist: string; cover: string | null; plays: number }
  >();
  const artistStats = new Map<
    string,
    { id: string; name: string; plays: number; cover: string | null }
  >();

  for (const p of plays) {
    const t = p.track;
    if (!t) continue;

    const cover = t.album?.images?.[1]?.url ?? t.album?.images?.[0]?.url ?? null;

    const song = songCounts.get(t.id);
    if (song) {
      song.plays += 1;
    } else {
      songCounts.set(t.id, {
        id: t.id,
        title: t.name,
        artist: t.artists.map((a) => a.name).join(", "),
        cover,
        plays: 1,
      });
    }

    const primary = t.artists?.[0];
    if (primary?.id) {
      const artist = artistStats.get(primary.id);
      if (artist) {
        artist.plays += 1;
        if (!artist.cover && cover) artist.cover = cover;
      } else {
        artistStats.set(primary.id, {
          id: primary.id,
          name: primary.name,
          plays: 1,
          cover,
        });
      }
    }
  }

  const topSongs = [...songCounts.values()]
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 5);

  // Your most-played artists this week
  const rankedArtists = [...artistStats.values()]
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 8);

  const lookups = await Promise.all(
    rankedArtists.map((a) => spotify<ArtistInfo>(`/artists/${a.id}`, token))
  );

  // Spotify's genres for each artist (direct lookup, then top-artists backup)
  const spotifyGenres = rankedArtists.map(
    (a, i) =>
      (lookups[i]?.genres?.length
        ? lookups[i]!.genres
        : topByName.get(a.name.toLowerCase())?.genres) ?? []
  );

  const spotifyImage0 =
    lookups[0]?.images?.[0]?.url ??
    topByName.get(rankedArtists[0]?.name.toLowerCase() ?? "")?.images?.[0]?.url ??
    null;

  // Ask Deezer for your top 3 artists when Spotify had no genres (or no photo)
  const extras = await Promise.all(
    rankedArtists.slice(0, 3).map(async (a, i) => {
      const needs = spotifyGenres[i].length === 0 || (i === 0 && !spotifyImage0);
      return needs ? deezerExtras(a.name) : null;
    })
  );

  // Top genre, weighted by how much you played each artist
  const genreCounts = new Map<string, number>();
  rankedArtists.forEach((a, i) => {
    const genres = spotifyGenres[i].length
      ? spotifyGenres[i]
      : extras[i]?.genres ?? [];

    for (const g of genres) {
      genreCounts.set(g, (genreCounts.get(g) ?? 0) + a.plays);
    }
  });

  const topGenre =
    [...genreCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  // Top artist, with a picture (Spotify photo, then Deezer photo, then album cover)
  const best = rankedArtists[0];
  const topArtist = best
    ? {
        name: best.name,
        image: spotifyImage0 ?? extras[0]?.image ?? best.cover,
        plays: best.plays,
      }
    : null;

  return NextResponse.json({
    topSongs,
    topArtist,
    topGenre,
    listening: {
      minutes: Math.round(totalMs / 60000),
      plays: plays.length,
      limited,
    },
  });
}
