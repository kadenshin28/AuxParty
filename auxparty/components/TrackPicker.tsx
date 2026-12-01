"use client";

import { useState } from "react";

export type Track = {
  id: string;
  name: string;
  artist: string;
  image?: string | null;
  url: string;
};

export default function TrackPicker({ onSubmit }: { onSubmit: (t: Track) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [picked, setPicked] = useState<Track | null>(null);
  const [loading, setLoading] = useState(false);

  async function search() {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(query)}`, {
        cache: "no-store",
      });
      setResults(res.ok ? await res.json() : []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="Search for a song..."
          className="flex-1 rounded-xl border border-white/10 bg-[#15151f] px-4 py-2.5 text-sm outline-none focus:border-purple-500/50"
        />
        <button
          onClick={search}
          className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold hover:bg-purple-500"
        >
          {loading ? "..." : "Search"}
        </button>
      </div>

      {!picked && results.length > 0 && (
        <div className="mt-4 flex flex-col gap-2">
          {results.map((t) => (
            <button
              key={t.id}
              onClick={() => setPicked(t)}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#15151f] p-3 text-left hover:border-purple-500/30"
            >
              {t.image && <img src={t.image} alt="" className="h-10 w-10 rounded" />}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{t.name}</p>
                <p className="truncate text-xs text-neutral-400">{t.artist}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {picked && (
        <div className="mt-4 rounded-2xl border border-purple-500/40 bg-[#15151f] p-4">
          <p className="text-sm font-semibold">{picked.name}</p>
          <p className="text-xs text-neutral-400">{picked.artist}</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => onSubmit(picked)}
              className="rounded-xl bg-purple-600 px-5 py-2 text-sm font-semibold hover:bg-purple-500"
            >
              Lock it in
            </button>
            <button
              onClick={() => setPicked(null)}
              className="rounded-xl border border-white/10 px-5 py-2 text-sm"
            >
              Change
            </button>
          </div>
        </div>
      )}
    </div>
  );
}