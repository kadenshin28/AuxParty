import { NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { TOTAL_ROUNDS, pickPrompt } from "@/lib/rooms";
import { prompts } from "@/lib/prompts";
import { getTrack } from "@/lib/spotifyApp";
import { checkTrack } from "@/lib/rules";
type Ctx = { params: Promise<{ code: string }> };

const roomRef = (code: string) => db.collection("rooms").doc(code.toUpperCase());

export async function GET(req: Request, { params }: Ctx) {
  const { code } = await params;
  const playerId = new URL(req.url).searchParams.get("playerId") ?? "";
  const snap = await roomRef(code).get();
  if (!snap.exists) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const r = snap.data()!;
  return NextResponse.json({
    code: r.code,
    status: r.status,
    round: r.round,
    totalRounds: TOTAL_ROUNDS,
    prompt: r.prompt,
    // player ids are never sent to clients, so nobody can fake being the host
    players: Object.entries(r.players ?? {}).map(([id, p]: [string, any]) => ({
      name: p.name,
      isHost: id === r.hostId,
      submitted: !!r.submissions?.[id],
    })),
    me: {
      joined: !!r.players?.[playerId],
      isHost: playerId === r.hostId,
      submitted: !!r.submissions?.[playerId],
    },
    // only rounds that were already revealed
    history: r.history ?? [],
  });
}

export async function POST(req: Request, { params }: Ctx) {
  const { code } = await params;
  const { action, playerId, name, track } = await req.json();
  if (!playerId) return NextResponse.json({ error: "Missing player" }, { status: 400 });

  const ref = roomRef(code);
  if (action === "submit") {
  const snap = await ref.get();
  const rules = prompts.find((p) => p.text === snap.data()?.prompt)?.rules;
  if (rules?.length) {
    const full = await getTrack(String(track?.id ?? ""));
    if (!full) return NextResponse.json({ error: "Couldn't check that song, try again" }, { status: 400 });
    const problem = checkTrack(full, rules);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  }
}

  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("Room not found");
      const room = snap.data()!;
      const isHost = room.hostId === playerId;
      const players = room.players ?? {};

      switch (action) {
        case "join": {
          const cleanName = String(name ?? "").trim().slice(0, 20);
          if (!cleanName) throw new Error("Name required");
          if (!players[playerId]) {
            if (Object.keys(players).length >= 12) throw new Error("Room is full");
            if (room.status !== "lobby") throw new Error("Game already started");
          }
          tx.update(ref, { [`players.${playerId}`]: { name: cleanName } });
          break;
        }

        case "start": {
          if (!isHost || room.status !== "lobby") throw new Error("Not allowed");
          const prompt = pickPrompt([]).text;
          tx.update(ref, {
            status: "question",
            round: 1,
            prompt,
            usedPrompts: [prompt],
            submissions: {},
          });
          break;
        }

        case "submit": {
          if (!players[playerId] || room.status !== "question") throw new Error("Not allowed");
          if (!track?.id || !track?.name) throw new Error("Invalid song");
          const clean = {
            id: String(track.id).slice(0, 40),
            name: String(track.name).slice(0, 120),
            artist: String(track.artist ?? "").slice(0, 120),
            image: track.image ? String(track.image).slice(0, 300) : null,
            url: String(track.url ?? "").slice(0, 300),
          };
          tx.update(ref, { [`submissions.${playerId}`]: clean });
          break;
        }

        case "reveal": {
          if (!isHost || room.status !== "question") throw new Error("Not allowed");
          const picks = Object.entries(room.submissions ?? {}).map(([id, t]) => ({
            player: players[id]?.name ?? "?",
            track: t,
          }));
          tx.update(ref, {
            status: "reveal",
            history: [...(room.history ?? []), { prompt: room.prompt, picks }],
          });
          break;
        }

        case "next": {
          if (!isHost || room.status !== "reveal") throw new Error("Not allowed");
          if (room.round >= TOTAL_ROUNDS) {
            tx.update(ref, { status: "ended" });
          } else {
            const used = room.usedPrompts ?? [];
            const prompt = pickPrompt(used).text;
            tx.update(ref, {
              status: "question",
              round: room.round + 1,
              prompt,
              usedPrompts: [...used, prompt],
              submissions: {},
            });
          }
          break;
        }

        default:
          throw new Error("Unknown action");
      }
    });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Error" }, { status: 400 });
  }
}