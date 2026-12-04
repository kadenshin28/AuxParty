"use client";

import { useEffect, useState } from "react";

type ArtistResult = { id: string; name: string; image: string | null; genres: string[] };

export default function ArtistPicker({
  value,
  onChange,
  genre,
}: {
  value: string;
  onChange: (name: string) => void;
  genre?: string; // used for suggestions before the user types
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ArtistResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (value) return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    else if (genre) params.set("genre", genre);
    else {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/spotify/artists?${params}`, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        setResults(res.ok && Array.isArray(data) ? data : []);
      } finally {
        setLoading(false);
      }
    }, 300); // wait for the user to stop typing
    return () => clearTimeout(timer);
  }, [query, genre, value]);

  // an artist is selected: show it as a chip
  if (value) {
    return (
      <div className="mt-2 flex items-center justify-between rounded-xl border border-purple-500/40 bg-[#15151f] px-4 py-3 text-sm">
        <span>🎯 {value}</span>
        <button
          onClick={() => {
            onChange("");
            setQuery("");
          }}
          className="text-neutral-400 hover:text-white"
        >
          ✕
        </button>
      </div>
    );
  }

  return (
    <div className="relative mt-2">
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        placeholder={genre ? "Search any artist, or pick a suggestion" : "Search for any artist..."}
        className="w-full rounded-xl border border-white/10 bg-[#15151f] px-4 py-3 text-sm outline-none focus:border-purple-500/50"
      />

      {open && (loading || results.length > 0) && (
        <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-white/10 bg-[#15151f] shadow-xl">
          {loading && results.length === 0 && (
            <p className="px-4 py-3 text-sm text-neutral-400">Searching...</p>
          )}
          {results.map((a) => (
            <button
              key={a.id}
              // onMouseDown fires before the input's blur closes the list
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(a.name);
                setOpen(false);
                setQuery("");
              }}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5"
            >
              {a.image ? (
                <img src={a.image} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <div className="h-9 w-9 rounded-full bg-white/10" />
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{a.name}</p>
                {a.genres.length > 0 && (
                  <p className="truncate text-xs text-neutral-400">{a.genres.join(", ")}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}