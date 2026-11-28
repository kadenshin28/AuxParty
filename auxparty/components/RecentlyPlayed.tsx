"use client";

import { useEffect, useState } from "react";

type Track = {
  id: string;
  song: string;
  artist: string;
  albumArt: string | null;
  playedAt: string;
};

type Status = "loading" | "ready" | "needs_connect" | "error";

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function RecentlyPlayed() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/spotify/recently-played");
        if (res.status === 401 || res.status === 403) {
          setStatus("needs_connect");
          return;
        }
        if (!res.ok) {
          setStatus("error");
          return;
        }
        setTracks(await res.json());
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    }
    load();
  }, []);

  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xl font-bold">Recently Played</h3>
        <span className="text-xs text-neutral-500">Your listening history</span>
      </div>

      {status === "loading" && (
        <p className="text-sm text-neutral-500">Loading...</p>
      )}

      {status === "needs_connect" && (
        <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center">
          <p className="font-semibold">Connect Spotify to see your history</p>
          <a
            href="/api/spotify/login"
            className="mt-4 inline-block rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold hover:bg-purple-500"
          >
            Connect Spotify
          </a>
        </div>
      )}

      {status === "error" && (
        <p className="text-sm text-neutral-500">
          Couldn&apos;t load your recent songs right now.
        </p>
      )}

      {status === "ready" && tracks.length === 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center">
          <div className="mb-3 text-3xl">♫</div>
          <p className="font-semibold">Nothing played yet</p>
          <p className="mt-2 text-sm text-neutral-400">
            Your recently played songs will show up here.
          </p>
        </div>
      )}

      {status === "ready" && tracks.length > 0 && (
        <div className="flex flex-col gap-3">
          {tracks.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#15151f] p-3"
            >
              {t.albumArt ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={t.albumArt}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 text-xl">
                  ♫
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{t.song}</p>
                <p className="truncate text-sm text-neutral-400">{t.artist}</p>
              </div>

              <span className="text-xs text-neutral-500">
                {timeAgo(t.playedAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
