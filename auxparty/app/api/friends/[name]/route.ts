import { NextRequest, NextResponse } from "next/server";
import { findProfileByName, getReactions } from "../../../../lib/userStore";

type LikedSong = {
  id: string;
  title: string;
  artist: string;
  cover: string | null;
};

type Reaction = {
  id: string;
  from: string;
  emoji: string;
  song: string;
  artist: string;
};

type Profile = {
  name: string;
  avatar: string | null;
  followers: number;
  likedSongs: LikedSong[];
  reactions: Reaction[];
  source: "spotify" | "database" | "none";
};

async function spotify<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(`https://api.spotify.com/v1${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function loadReactions(userId: string): Promise<Reaction[]> {
  try {
    const reactions = await getReactions(userId);
    return reactions.map((r) => ({
      id: r.id,
      from: r.from,
      emoji: r.emoji,
      song: r.song,
      artist: r.artist,
    }));
  } catch (err) {
    console.error("Failed to load reactions:", err);
    return [];
  }
}

async function loadFromDatabase(name: string): Promise<Profile | null> {
  try {
    const p = await findProfileByName(name);
    if (!p) return null;

    return {
      name: p.name,
      avatar: p.avatar,
      followers: p.followers,
      likedSongs: p.likedSongs,
      reactions: await loadReactions(p.id),
      source: "database",
    };
  } catch (err) {
    console.error("Failed to load profile from database:", err);
    return null;
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name: raw } = await params;
  const name = decodeURIComponent(raw);
  const wanted = name.toLowerCase();

  // 1. The signed-in user: everything is live from Spotify
  const token = req.cookies.get("spotify_access_token")?.value;

  if (token) {
    const me = await spotify<{
      id: string;
      display_name?: string;
      images?: { url: string }[];
      followers?: { total: number };
    }>("/me", token);

    const isMe =
      me &&
      (wanted === "me" ||
        wanted === me.id.toLowerCase() ||
        wanted === (me.display_name ?? "").toLowerCase());

    if (me && isMe) {
      const liked = await spotify<{
        items?: {
          track: {
            id: string;
            name: string;
            artists: { name: string }[];
            album?: { images?: { url: string }[] };
          };
        }[];
      }>("/me/tracks?limit=10", token);

      const profile: Profile = {
        name: me.display_name ?? me.id,
        avatar: me.images?.[0]?.url ?? null,
        followers: me.followers?.total ?? 0,
        likedSongs: (liked?.items ?? []).map((i) => ({
          id: i.track.id,
          title: i.track.name,
          artist: i.track.artists.map((a) => a.name).join(", "),
          cover: i.track.album?.images?.[1]?.url ?? null,
        })),
        reactions: await loadReactions(me.id),
        source: "spotify",
      };

      return NextResponse.json(profile);
    }
  }

  // 2. Everyone else: from Firestore
  const stored = await loadFromDatabase(name);
  if (stored) return NextResponse.json(stored);

  // Nothing saved yet: an honest empty profile, not made-up data
  const empty: Profile = {
    name,
    avatar: null,
    followers: 0,
    likedSongs: [],
    reactions: [],
    source: "none",
  };
  return NextResponse.json(empty);
}
