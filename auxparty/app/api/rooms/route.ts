import { NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { makeCode } from "@/lib/rooms";

export async function POST(req: Request) {
  const { playerId, name } = await req.json();
  if (!playerId || !String(name ?? "").trim()) {
    return NextResponse.json({ error: "Name required" }, { status: 400 });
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
        players: { [playerId]: { name: String(name).trim().slice(0, 20) } },
        submissions: {},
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