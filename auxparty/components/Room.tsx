"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import TrackPicker, { Track } from "./TrackPicker";
import { categories } from "../lib/categories";
import { ROUND_SECONDS, TIME_OPTIONS } from "../lib/config";


type Pick = { player: string; track: Track; points: number; shared: number; plays: number | null };
type Round = { prompt: string; picks: Pick[] };
type Player = { name: string; isHost: boolean; submitted: boolean; score: number };
type RoomState = {
  code: string;
  status: "lobby" | "question" | "reveal" | "ended";
  round: number;
  totalRounds: number;
  prompt: string;
  category: string;
  artist?: string | null;
  endsAt: number;
  now: number;
  roundSeconds: number;
  players: Player[];
  me: { joined: boolean; isHost: boolean; submitted: boolean };
  history: Round[];
};
const tier = (pts: number) =>
  pts >= 150 ? "Underground" : pts >= 100 ? "Indie" : pts >= 50 ? "Mainstream" : "Platinum";

const fmtPlays = (n: number) =>
  n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : `${n}`;
function Leaderboard({ players }: { players: Player[] }) {
  return (
    <div className="mb-6 flex flex-col gap-2">
      {players.map((p, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-xl border border-white/10 bg-[#15151f] px-4 py-2.5 text-sm"
        >
          <span>
            <span className="mr-2 text-neutral-500">{i + 1}</span>
            {p.name}
          </span>
          <span className="font-semibold text-purple-300">{p.score}</span>
        </div>
      ))}
    </div>
  );
}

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
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{p.track.name}</p>
              <p className="truncate text-xs text-neutral-400">{p.track.artist}</p>
              <p className="text-xs text-purple-300">{p.player}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold">+{p.points}</p>
              <p className="text-[10px] text-neutral-400">{tier(p.points)}</p>
              {p.plays != null && (
                <p className="text-[10px] text-neutral-500">{fmtPlays(p.plays)} plays</p>
              )}
            </div>
          </a>
        ))}
        {round.picks.length === 0 && (
          <p className="text-sm text-neutral-500">Nobody locked in a song this round.</p>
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
  const [left, setLeft] = useState(ROUND_SECONDS);
  const offset = useRef(0); // server time minus local time
  const autoRevealed = useRef(-1);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/rooms/${code}?playerId=${playerId}`, { cache: "no-store" });
    if (res.status === 404) return setError("Room not found");
    if (res.ok) {
      const data: RoomState = await res.json();
      offset.current = data.now - Date.now();
      setState(data);
    }
  }, [code, playerId]);

  const call = useCallback(
    (action: string, extra: object = {}) =>
      fetch(`/api/rooms/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, playerId, name, ...extra }),
      }),
    [code, playerId, name]
  );

  const act = useCallback(
    async (action: string, extra: object = {}) => {
      const res = await call(action, extra);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      setError("");
      refresh();
    },
    [call, refresh]
  );

  useEffect(() => {
    act("join");
  }, [act]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2000);
    return () => clearInterval(id);
  }, [refresh]);

  // countdown
  useEffect(() => {
    if (!state || state.status !== "question") return;
    const tick = () =>
      setLeft(Math.max(0, Math.ceil((state.endsAt - (Date.now() + offset.current)) / 1000)));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [state?.status, state?.endsAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // auto reveal when time is up or everyone has locked in (any player can trigger it)
  useEffect(() => {
    if (!state || state.status !== "question") return;
    const allIn = state.players.length > 0 && state.players.every((p) => p.submitted);
    const timeUp = Date.now() + offset.current >= state.endsAt;
    if ((timeUp || allIn) && autoRevealed.current !== state.round) {
      autoRevealed.current = state.round;
      call("reveal").then(refresh).catch(() => {});
    }
  }, [left, state, call, refresh]);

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

  const cat = categories.find((c) => c.id === state.category);
  const total = state.roundSeconds ?? ROUND_SECONDS;
  const submittedCount = state.players.filter((p) => p.submitted).length;
  const lastRound = state.history[state.history.length - 1];

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs text-neutral-500">ROOM CODE</p>
          <p className="text-2xl font-bold tracking-widest">{state.code}</p>
          <p className="text-xs text-neutral-500">
            {state.artist ? `🎯 ${state.artist}` : `${cat?.emoji ?? ""} ${cat?.label ?? ""}`}
          </p>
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
          <p className="mt-1 text-sm text-neutral-400">
            {state.totalRounds} questions, {total} seconds each. Rarer picks score more.
          </p>

          {state.me.isHost && (
            <div className="mt-4">
              <p className="mb-2 text-xs text-neutral-500">TIME PER QUESTION</p>
              <div className="flex gap-2">
                {TIME_OPTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => act("setTime", { seconds: s })}
                    className={`flex-1 rounded-xl border py-2 text-sm transition ${
                      total === s
                        ? "border-purple-500 bg-purple-500/20 text-white"
                        : "border-white/10 text-neutral-400 hover:border-purple-500/40"
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>
          )}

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
            QUESTION {state.round} OF {state.totalRounds}
          </p>

          <div className="mt-3 text-center">
            <p
              className={`text-6xl font-extrabold tabular-nums ${
                left <= 5 ? "animate-pulse text-red-400" : ""
              }`}
            >
              {left}
            </p>
            <p className="text-xs text-neutral-500">seconds left</p>
          </div>

          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full transition-[width] duration-1000 ease-linear ${
                left <= 5 ? "bg-red-500" : "bg-purple-500"
              }`}
              style={{ width: `${(left / total) * 100}%` }}
            />
          </div>

          <h2 className="mt-5 text-3xl font-bold">{state.prompt}</h2>
          <p className="mt-1 text-sm text-neutral-400">The rarer your pick, the more points.</p>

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
              className="mt-4 w-full rounded-xl border border-white/10 py-2.5 text-sm hover:border-purple-500/40"
            >
              Reveal now
            </button>
          )}
        </div>
      )}

      {state.status === "reveal" && lastRound && (
        <div>
          <p className="text-sm font-medium text-purple-400">
            QUESTION {state.round} OF {state.totalRounds}
          </p>
          <h2 className="mb-4 mt-2 text-2xl font-bold">The picks</h2>
          <PickList round={lastRound} />

          <h3 className="mb-2 text-lg font-semibold">Leaderboard</h3>
          <Leaderboard players={state.players} />

          {state.me.isHost ? (
            <button
              onClick={() => act("next")}
              className="w-full rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-500"
            >
              {state.round >= state.totalRounds ? "See final results" : "Next question"}
            </button>
          ) : (
            <p className="text-center text-sm text-neutral-400">Waiting for the host...</p>
          )}
        </div>
      )}

      {state.status === "ended" && (
        <div>
          <h2 className="text-3xl font-bold">Game over</h2>
          {state.players[0] && (
            <p className="mb-4 mt-2 text-neutral-300">🏆 {state.players[0].name} wins!</p>
          )}
          <Leaderboard players={state.players} />
          <h3 className="mb-3 text-lg font-semibold">Every round</h3>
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