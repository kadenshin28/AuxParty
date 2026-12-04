import { NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { makeCode } from "@/lib/rooms";
import { categories } from "@/lib/categories";
import { resolveArtist } from "@/lib/spotifyApp";
import { ROUND_SECONDS, TIME_OPTIONS } from "@/lib/config";

export async function POST(req: Request) {
  const { playerId, name, category, artist, roundSeconds } = await req.json(); // added roundSeconds
  if (!playerId || !String(name ?? "").trim()) {
    return NextResponse.json({ error: "Name required" }, { status: 400 });
  }

  const cat = categories.some((c) => c.id === category) ? category : "mixed";

  // added: only accept the allowed time options, otherwise use the default
  const secs = TIME_OPTIONS.includes(Number(roundSeconds)) ? Number(roundSeconds) : ROUND_SECONDS;

  let artistName: string | null = null;
  if (artist && String(artist).trim()) {
    const found = await resolveArtist(String(artist).trim().slice(0, 60));
    if (!found) {
      return NextResponse.json({ error: "Couldn't find that artist on Spotify" }, { status: 400 });
    }
    artistName = found.name;
  }

  for (let i = 0; i < 5; i++) {
    const code = makeCode();
    try {
      await db.collection("rooms").doc(code).create({
        code,
        hostId: playerId,
        status: "lobby",
        round: 0,
        prompt: "",
        usedPrompts: [],
        category: artistName ? "mixed" : cat,
        artist: artistName,
        roundSeconds: secs, // added
        players: { [playerId]: { name: String(name).trim().slice(0, 20) } },
        submissions: {},
        scores: {},
        history: [],
        createdAt: Date.now(),
      });
      return NextResponse.json({ code });
    } catch {
      // code already exists, try another
    }
  }
  return NextResponse.json({ error: "Could not create room" }, { status: 500 });
}