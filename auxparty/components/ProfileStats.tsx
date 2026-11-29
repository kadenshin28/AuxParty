"use client";

import { useEffect, useState } from "react";
import { spotifySearchUrl } from "../lib/spotifyLink";

type Stats = {
  topSongs: {
    id: string;
    title: string;
    artist: string;
    cover: string | null;
    plays: number;
  }[];
  topArtist: { name: string; image: string | null; plays: number } | null;
  topGenre: string | null;
  listening: { minutes: number; plays: number; limited: boolean };
};

function formatTime(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export default function ProfileStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [artistImgBroken, setArtistImgBroken] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "reconnect" | "error">(
    "loading"
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/stats", { cache: "no-store" });

        if (res.status === 401 || res.status === 403) {
          if (!cancelled) setStatus("reconnect");
          return;
        }
        if (!res.ok) throw new Error("bad response");

        const json = await res.json();
        if (!cancelled) {
          setStats(json);
          setStatus("ready");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xl font-bold">Your week</h3>
        <span className="text-xs text-neutral-500">Last 7 days</span>
      </div>

      {status === "loading" && (
        <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center text-sm text-neutral-400">
          Loading your stats...
        </div>
      )}

      {status === "reconnect" && (
        <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center">
          <p className="text-sm text-neutral-400">
            Connect Spotify to see your stats.
          </p>
          <a
            href="/api/spotify/login"
            className="mt-3 inline-block text-sm font-semibold text-purple-400 hover:text-purple-300"
          >
            Connect Spotify →
          </a>
        </div>
      )}

      {status === "error" && (
        <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center text-sm text-neutral-400">
          Couldn&apos;t load your stats right now.
        </div>
      )}

      {status === "ready" && stats && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {/* Listening time */}
            <div className="rounded-2xl border border-white/10 bg-[#15151f] p-4">
              <p className="text-xs text-neutral-400">Listening time</p>
              <p className="mt-2 text-2xl font-bold">
                {formatTime(stats.listening.minutes)}
              </p>
            </div>

            {/* Top genre */}
            <div className="rounded-2xl border border-white/10 bg-[#15151f] p-4">
              <p className="text-xs text-neutral-400">Top genre</p>
              <p className="mt-2 text-2xl font-bold capitalize">
                {stats.topGenre ?? "—"}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">This week</p>
            </div>

            {/* Top artist */}
            <div className="col-span-2 flex items-center gap-4 rounded-2xl border border-white/10 bg-[#15151f] p-4">
              {stats.topArtist?.image && !artistImgBroken ? (
                <img
                    src={stats.topArtist.image}
                    alt={stats.topArtist.name}
                    referrerPolicy="no-referrer"
                    onError={() => setArtistImgBroken(true)}
                    className="h-14 w-14 rounded-full object-cover"
                />
                ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0c0c14] text-xl">
                    ♫
                </div>
                )}
              <div className="min-w-0">
                <p className="text-xs text-neutral-400">Top artist</p>
                <p className="truncate text-lg font-bold">
                  {stats.topArtist?.name ?? "—"}
                </p>
                <p className="text-[11px] text-neutral-500">

                </p>
              </div>
            </div>
          </div>

          {stats.listening.limited}

          {/* Top songs */}
          <h4 className="mb-3 mt-6 text-sm font-semibold text-neutral-300">
            Top songs this week
          </h4>

          {stats.topSongs.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center text-sm text-neutral-400">
              Nothing played in the last 7 days. Play some music and it will
              show up here.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {stats.topSongs.map((s, index) => (
                <a
                  key={s.id}
                  href={spotifySearchUrl(s.title, s.artist)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#15151f] p-3 transition hover:border-purple-500/30"
                >
                  <span className="w-5 text-center text-xs text-neutral-500">
                    {index + 1}
                  </span>

                  {s.cover ? (
                    <img
                      src={s.cover}
                      alt=""
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#0c0c14] text-xl">
                      ♫
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.title}</p>
                    <p className="truncate text-xs text-neutral-400">
                      {s.artist}
                    </p>
                  </div>

                  <span className="text-xs text-neutral-500">
                    {s.plays} times played
                  </span>
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
