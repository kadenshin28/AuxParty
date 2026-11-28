// app/api/reactions/route.ts
// Returns reactions the signed-in user has RECEIVED (Feed.tsx's Profile tab).
import { NextRequest, NextResponse } from "next/server";
import { getReactions } from "../../../lib/userStore";

export async function GET(req: NextRequest) {
  const userId = req.cookies.get("spotify_user_id")?.value;
  if (!userId) return NextResponse.json([]);

  try {
    const reactions = await getReactions(userId);
    return NextResponse.json(
      reactions.map((r) => ({
        id: r.id,
        from: r.from,
        emoji: r.emoji,
        song: r.song,
        artist: r.artist,
      }))
    );
  } catch (err) {
    console.error("Failed to load reactions:", err);
    return NextResponse.json([], { status: 500 });
  }
}
