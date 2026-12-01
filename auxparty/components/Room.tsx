"use client";

import { useCallback, useEffect, useState } from "react";
import TrackPicker, { Track } from "./TrackPicker";

type Pick = { player: string; track: Track };
type Round = { prompt: string; picks: Pick[] };
type RoomState = {
  code: string;
  status: "lobby" | "question" | "reveal" | "ended";
  round: number;
  totalRounds: number;
  prompt: string;
  players: { name: string; isHost: boolean; submitted: boolean }[];
  me: { joined: boolean; isHost: boolean; submitted: boolean };
  history: Round[];
};

function PickList({ round }: { round: Round }) {
  return (
    <div className="mb-6">
      <p className="mb-2 text-sm font-medium text-purple-400">{round.prompt}</p>
      <div className="flex flex-col gap-2">
        {round.picks.map((p, i) => (
          <a
            key={i}
            href={p.track.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#15151f] p-3 hover:border-purple-500/30"
          >
            {p.track.image && <img src={p.track.image} alt="" className="h-12 w-12 rounded" />}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{p.track.name}</p>
              <p className="truncate text-xs text-neutral-400">{p.track.artist}</p>
              <p className="text-xs text-purple-300">{p.player}</p>
            </div>
          </a>
        ))}
        {round.picks.length === 0 && (
          <p className="text-sm text-neutral-500">Nobody picked a song this round.</p>
        )}
      </div>
    </div>
  );
}

export default function Room({
  code,
  playerId,
  name,
  onLeave,
}: {
  code: string;
  playerId: string;
  name: string;
  onLeave: () => void;
}) {
  const [state, setState] = useState<RoomState | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/rooms/${code}?playerId=${playerId}`, { cache: "no-store" });
    if (res.status === 404) return setError("Room not found");
    if (res.ok) setState(await res.json());
  }, [code, playerId]);

  const act = useCallback(
    async (action: string, extra: object = {}) => {
      const res = await fetch(`/api/rooms/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, playerId, name, ...extra }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      setError("");
      refresh();
    },
    [code, playerId, name, refresh]
  );

  useEffect(() => {
    act("join");
  }, [act]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2000);
    return () => clearInterval(id);
  }, [refresh]);

  async function share() {
    const link = `${window.location.origin}/join/${code}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Join my AuxParty game", url: link });
        return;
      } catch {}
    }
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!state) {
    return (
      <div className="text-center text-neutral-400">
        {error || "Joining..."}
        {error && (
          <button onClick={onLeave} className="mt-4 block w-full text-purple-400">
            Back
          </button>
        )}
      </div>
    );
  }

  const submittedCount = state.players.filter((p) => p.submitted).length;
  const lastRound = state.history[state.history.length - 1];

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs text-neutral-500">ROOM CODE</p>
          <p className="text-2xl font-bold tracking-widest">{state.code}</p>
        </div>
        <button
          onClick={share}
          className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:border-purple-500/40"
        >
          {copied ? "Link copied!" : "Share link"}
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {state.status === "lobby" && (
        <div>
          <h2 className="text-2xl font-bold">Waiting for players</h2>
          <div className="mt-4 flex flex-col gap-2">
            {state.players.map((p, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-[#15151f] p-3 text-sm">
                {p.name} {p.isHost && <span className="text-purple-400">· host</span>}
              </div>
            ))}
          </div>
          {state.me.isHost ? (
            <button
              onClick={() => act("start")}
              className="mt-6 w-full rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-500"
            >
              Start game
            </button>
          ) : (
            <p className="mt-6 text-center text-sm text-neutral-400">Waiting for the host to start...</p>
          )}
        </div>
      )}

      {state.status === "question" && (
        <div>
          <p className="text-sm font-medium text-purple-400">
            ROUND {state.round} OF {state.totalRounds}
          </p>
          <h2 className="mt-2 text-3xl font-bold">{state.prompt}</h2>

          <div className="mt-6">
            {state.me.submitted ? (
              <p className="rounded-xl border border-white/10 bg-[#15151f] p-4 text-sm text-neutral-300">
                Locked in! Waiting for everyone else...
              </p>
            ) : (
              <TrackPicker onSubmit={(track) => act("submit", { track })} />
            )}
          </div>

          <p className="mt-6 text-sm text-neutral-400">
            {submittedCount} of {state.players.length} players locked in
          </p>

          {state.me.isHost && (
            <button
              onClick={() => act("reveal")}
              className="mt-4 w-full rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-500"
            >
              Reveal answers
            </button>
          )}
        </div>
      )}

      {state.status === "reveal" && lastRound && (
        <div>
          <p className="text-sm font-medium text-purple-400">
            ROUND {state.round} OF {state.totalRounds}
          </p>
          <h2 className="mb-4 mt-2 text-2xl font-bold">The picks</h2>
          <PickList round={lastRound} />
          {state.me.isHost ? (
            <button
              onClick={() => act("next")}
              className="w-full rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-500"
            >
              {state.round >= state.totalRounds ? "Finish game" : "Next question"}
            </button>
          ) : (
            <p className="text-center text-sm text-neutral-400">Waiting for the host...</p>
          )}
        </div>
      )}

      {state.status === "ended" && (
        <div>
          <h2 className="mb-4 text-3xl font-bold">Game over</h2>
          {state.history.map((r, i) => (
            <PickList key={i} round={r} />
          ))}
          <button
            onClick={onLeave}
            className="w-full rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-500"
          >
            Back to menu
          </button>
        </div>
      )}
    </section>
  );
}