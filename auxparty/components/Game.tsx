"use client";

import { useEffect, useState } from "react";
import Room from "./Room";
import ArtistPicker from "./ArtistPicker";
import { getPlayerId } from "../lib/player";
import { categories } from "../lib/categories";
import { TIME_OPTIONS, ROUND_SECONDS } from "../lib/config";

// category -> Spotify genre used for suggestions before the user types
const genreFor: Record<string, string> = {
  hiphop: "hip hop",
  pop: "pop",
  rnb: "r&b",
  rock: "rock",
  country: "country",
};

export default function Game({ initialCode = "" }: { initialCode?: string }) {
  const [name, setName] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [category, setCategory] = useState("mixed");
  const [artist, setArtist] = useState("");
  const [joinCode, setJoinCode] = useState(initialCode.toUpperCase());
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(ROUND_SECONDS);

  useEffect(() => {
    setPlayerId(getPlayerId());
    setName(localStorage.getItem("username") ?? "");
  }, []);

  async function host() {
    if (!name.trim()) return setError("Enter your name first");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, name, category, artist, roundSeconds: seconds }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error ?? "Could not create room");
      setRoomCode(data.code);
    } finally {
      setBusy(false);
    }
  }

  function join() {
    if (!name.trim()) return setError("Enter your name first");
    if (joinCode.trim().length !== 4) return setError("Codes are 4 characters");
    setError("");
    setRoomCode(joinCode.trim().toUpperCase());
  }

  if (roomCode && playerId) {
    return (
      <Room
        code={roomCode}
        playerId={playerId}
        name={name.trim()}
        onLeave={() => setRoomCode("")}
      />
    );
  }

  return (
    <section>
      <p className="text-sm font-medium text-purple-400">PLAY</p>
      <h2 className="mt-2 text-3xl font-bold">Start a game</h2>
      <p className="mt-2 text-sm text-neutral-400">
        Host a room or join your friends with a code.
      </p>

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        maxLength={20}
        className="mt-6 w-full rounded-xl border border-white/10 bg-[#15151f] px-4 py-3 text-sm outline-none focus:border-purple-500/50"
      />

      <p className="mt-6 text-xs text-neutral-500">CATEGORY</p>
      <div
        className={`mt-2 flex flex-wrap gap-2 transition ${
          artist ? "pointer-events-none opacity-40" : ""
        }`}
      >
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              category === c.id
                ? "border-purple-500 bg-purple-500/20 text-white"
                : "border-white/10 text-neutral-400 hover:border-purple-500/40"
            }`}
          >
            {c.emoji} {c.label}
          </button>
        ))}
      </div>

      <p className="mt-6 text-xs text-neutral-500">OR PICK ONE ARTIST</p>
      <ArtistPicker value={artist} onChange={setArtist} genre={genreFor[category]} />
        <p className="mt-6 text-xs text-neutral-500">TIME PER QUESTION</p>
        <div className="mt-2 flex gap-2">
          {TIME_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setSeconds(s)}
              className={`flex-1 rounded-xl border py-2.5 text-sm transition ${
                seconds === s
                  ? "border-purple-500 bg-purple-500/20 text-white"
                  : "border-white/10 text-neutral-400 hover:border-purple-500/40"
              }`}
            >
              {s}s
            </button>
          ))}
        </div>
      <button
        onClick={host}
        disabled={busy}
        className="mt-4 w-full rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-500 disabled:opacity-50"
      >
        {busy ? "Creating..." : "Host a game"}
      </button>

      <div className="my-6 text-center text-xs text-neutral-500">or join one</div>

      <div className="flex gap-2">
        <input
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          placeholder="CODE"
          maxLength={4}
          className="flex-1 rounded-xl border border-white/10 bg-[#15151f] px-4 py-3 text-center text-lg font-bold tracking-widest outline-none focus:border-purple-500/50"
        />
        <button
          onClick={join}
          className="rounded-xl border border-purple-500/50 px-6 py-3 font-semibold hover:bg-purple-500/10"
        >
          Join
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
    </section>
  );
}