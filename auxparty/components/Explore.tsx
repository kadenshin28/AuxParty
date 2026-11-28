"use client";

import { useEffect, useRef, useState } from "react";
import { spotifySearchUrl } from "../lib/spotifyLink";

type Track = {
  id: string;
  title: string;
  artist: string;
  cover: string;
  preview: string | null;
};

type Tab = "popular" | "foryou";

export default function Explore() {
  const [tab, setTab] = useState<Tab>("popular");
  const [data, setData] = useState<Record<Tab, Track[] | null>>({
    popular: null,
    foryou: null,
  });
  const [personalized, setPersonalized] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load a tab the first time it's opened
  useEffect(() => {
    if (data[tab] !== null) return;

    async function load() {
      setLoading(true);
      setError(false);
      try {
        const url =
          tab === "popular" ? "/api/explore/trending" : "/api/explore/for-you";
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("bad response");

        const json = await res.json();
        setData((d) => ({ ...d, [tab]: json.tracks as Track[] }));
        if (tab === "foryou") setPersonalized(Boolean(json.personalized));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [tab, data]);

  // Stop audio when leaving the page
  useEffect(() => {
    return () => audioRef.current?.pause();
  }, []);

  function togglePreview(track: Track) {
    if (!track.preview) return;

    if (playingId === track.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }

    audioRef.current?.pause();
    const audio = new Audio(track.preview);
    audio.onended = () => setPlayingId(null);
    audio.play().catch(() => setPlayingId(null));
    audioRef.current = audio;
    setPlayingId(track.id);
  }

  function switchTab(next: Tab) {
    audioRef.current?.pause();
    setPlayingId(null);
    setTab(next);
  }

  const tracks = data[tab];

  return (
    <section>
      <div className="mb-8">
        <p className="text-sm font-medium text-purple-400">DISCOVER</p>
        <h2 className="mt-2 text-3xl font-bold">Explore</h2>
        <p className="mt-2 text-sm text-neutral-400">
          Find new music and discover what people love.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => switchTab("popular")}
          className={`rounded-2xl border bg-gradient-to-br from-purple-900 to-[#15151f] p-5 text-left transition hover:scale-[1.02] ${
            tab === "popular" ? "border-purple-400" : "border-white/10"
          }`}
        >
          <span className="text-3xl">♫</span>
          <h3 className="mt-6 font-bold">Popular music</h3>
          <p className="mt-1 text-xs text-neutral-400">
            Trending songs right now
          </p>
        </button>

        <button
          onClick={() => switchTab("foryou")}
          className={`rounded-2xl border bg-gradient-to-br from-pink-900 to-[#15151f] p-5 text-left transition hover:scale-[1.02] ${
            tab === "foryou" ? "border-pink-400" : "border-white/10"
          }`}
        >
          <span className="text-3xl">♡</span>
          <h3 className="mt-6 font-bold">Songs you may like</h3>
          <p className="mt-1 text-xs text-neutral-400">Picked for you</p>
        </button>
      </div>

      <div className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            {tab === "popular" ? "Trending now" : "Recommended for you"}
          </h3>
          {tab === "foryou" && tracks && !personalized && (
            <span className="text-xs text-neutral-500">
              Connect Spotify for better picks
            </span>
          )}
        </div>

        {loading && tracks === null && (
          <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center text-sm text-neutral-400">
            Loading songs...
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center">
            <p className="text-sm text-neutral-400">
              Couldn&apos;t load songs right now.
            </p>
            <button
              onClick={() => {
                setError(false);
                setData((d) => ({ ...d, [tab]: null }));
              }}
              className="mt-3 text-sm font-semibold text-purple-400 hover:text-purple-300"
            >
              Try again
            </button>
          </div>
        )}

        {tracks && tracks.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center text-sm text-neutral-400">
            No songs to show yet.
          </div>
        )}

        {tracks && tracks.length > 0 && (
          <div className="flex flex-col gap-3">
            {tracks.map((t, index) => (
              <div
                key={t.id}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#15151f] p-3"
              >
                <span className="w-5 text-center text-xs text-neutral-500">
                  {index + 1}
                </span>

                      <a
                        href={spotifySearchUrl(t.title, t.artist)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-w-0 flex-1 items-center gap-4"
                      >
                        {t.cover ? (
                          <img src={t.cover} alt="" className="h-12 w-12 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#0c0c14] text-xl">
                            ♫
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold hover:underline">{t.title}</p>
                          <p className="truncate text-xs text-neutral-400">{t.artist}</p>
                        </div>
                      </a>

                {t.preview && (
                  <button
                    onClick={() => togglePreview(t)}
                    aria-label={playingId === t.id ? "Pause preview" : "Play preview"}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-600 text-sm hover:bg-purple-500"
                  >
                    {playingId === t.id ? "❚❚" : "▶"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
