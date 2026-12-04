import { NextResponse } from "next/server";
import { db } from "@/lib/firebaseAdmin";
import { pickPrompt, scoreRound, makeDeck } from "@/lib/rooms";
import { TOTAL_ROUNDS, ROUND_SECONDS, TIME_OPTIONS } from "@/lib/config";
import { prompts, type Prompt, type Rule } from "@/lib/prompts";
import { getTrack } from "@/lib/spotifyApp";
import { checkTrack } from "@/lib/rules";
import { getPlays } from "@/lib/plays"; // remove this line if Spotify popularity works for you (see below)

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
    category: r.category ?? "mixed",
    artist: r.artist ?? null,
    endsAt: r.endsAt ?? 0,
    roundSeconds: r.roundSeconds ?? ROUND_SECONDS,
    now: Date.now(),
    players: Object.entries(r.players ?? {})
      .map(([id, p]: [string, any]) => ({
        name: p.name,
        isHost: id === r.hostId,
        submitted: !!r.submissions?.[id],
        score: r.scores?.[id] ?? 0,
      }))
      .sort((a, b) => b.score - a.score),
    me: {
      joined: !!r.players?.[playerId],
      isHost: playerId === r.hostId,
      submitted: !!r.submissions?.[playerId],
    },
    history: r.history ?? [],
  });
}

export async function POST(req: Request, { params }: Ctx) {
  const { code } = await params;
  const { action, playerId, name, track, seconds } = await req.json();
  if (!playerId) return NextResponse.json({ error: "Missing player" }, { status: 400 });

  const ref = roomRef(code);

  // validate the song against the prompt's rules, and build the saved version from Spotify's data
  let verified: any = null;
  if (action === "submit") {
    const snap = await ref.get();
    const room = snap.data();

    let rules: Rule[] | undefined =
      room?.deck?.find((p: Prompt) => p.text === room.prompt)?.rules ??
      prompts.find((p) => p.text === room?.prompt)?.rules;
    if (room?.artist) {
      // in artist games every answer must be by that artist
      rules = [{ type: "artists", all: [room.artist] }, ...(rules ?? [])];
    }

    const full = await getTrack(String(track?.id ?? ""));
    if (!full) return NextResponse.json({ error: "Couldn't check that song, try again" }, { status: 400 });

    if (rules?.length) {
      const problem = checkTrack(full, rules);
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    }

    const popularity = typeof full.popularity === "number" ? full.popularity : null;
    // only look up play counts when Spotify doesn't give us popularity
    const plays = popularity === null ? await getPlays(full.external_ids?.isrc) : null; // remove if popularity works

    verified = {
      id: full.id,
      name: String(full.name).slice(0, 120),
      artist: (full.artists ?? []).map((a: any) => a.name).join(", ").slice(0, 120),
      image: full.album?.images?.[2]?.url ?? full.album?.images?.[0]?.url ?? null,
      url: full.external_urls?.spotify ?? "",
      popularity,
      plays,
    };
  }

  // build the deck before the transaction (it calls Spotify)
  let deck: Prompt[] | null = null;
  if (action === "start") {
    const snap = await ref.get();
    const room = snap.data();
    if (room && room.hostId === playerId && room.status === "lobby") {
      deck = await makeDeck(room.category ?? "mixed", room.artist ?? null, TOTAL_ROUNDS);
    }
  }

  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("Room not found");
      const room = snap.data()!;
      const isHost = room.hostId === playerId;
      const players = room.players ?? {};
      const roundMs = (room.roundSeconds ?? ROUND_SECONDS) * 1000;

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

        case "setTime": {
          if (!isHost || room.status !== "lobby") throw new Error("Not allowed");
          if (!TIME_OPTIONS.includes(Number(seconds))) throw new Error("Invalid time");
          tx.update(ref, { roundSeconds: Number(seconds) });
          break;
        }

        case "start": {
          if (!isHost || room.status !== "lobby" || !deck) throw new Error("Not allowed");
          tx.update(ref, {
            status: "question",
            round: 1,
            deck,
            prompt: deck[0].text,
            usedPrompts: [deck[0].text],
            submissions: {},
            scores: {},
            endsAt: Date.now() + roundMs,
          });
          break;
        }

        case "submit": {
          if (!players[playerId] || room.status !== "question") throw new Error("Not allowed");
          if (Date.now() > (room.endsAt ?? 0) + 1500) throw new Error("Time's up!");
          if (!verified) throw new Error("Invalid song");
          tx.update(ref, { [`submissions.${playerId}`]: verified });
          break;
        }

        case "reveal": {
          if (room.status !== "question") throw new Error("Not allowed");
          const subs = room.submissions ?? {};
          const allIn = Object.keys(players).every((id) => subs[id]);
          const timeUp = Date.now() >= (room.endsAt ?? 0);
          if (!isHost && !timeUp && !allIn) throw new Error("Not allowed");

          const scored = scoreRound(subs);
          const scores: Record<string, number> = { ...(room.scores ?? {}) };
          const picks = Object.entries(subs).map(([id, t]: [string, any]) => {
            scores[id] = (scores[id] ?? 0) + scored[id].points;
            return {
              player: players[id]?.name ?? "?",
              track: t,
              points: scored[id].points,
              shared: scored[id].shared,
              plays: scored[id].plays,
            };
          });
          picks.sort((a, b) => b.points - a.points);

          tx.update(ref, {
            status: "reveal",
            scores,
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
            const prompt = room.deck?.[room.round]?.text ?? pickPrompt(used, room.category).text;
            tx.update(ref, {
              status: "question",
              round: room.round + 1,
              prompt,
              usedPrompts: [...used, prompt],
              submissions: {},
              endsAt: Date.now() + roundMs,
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