"use client";

import { useState } from "react";
import Link from "next/link";

type NowPlayingProps = {
  friend: string;
  song: string;
  artist: string;
};

type Reaction = "fire" | "thumbsdown" | "like" | null;

export default function NowPlaying({ friend, song, artist }: NowPlayingProps) {
  const [reaction, setReaction] = useState<Reaction>(null);

  function toggle(next: "fire" | "thumbsdown" | "like") {
    setReaction(reaction === next ? null : next);
  }

   return (
  <div className="flex items-center justify-between gap-4 rounded-2xl bg-neutral-900 p-4">
    <div>
      <h3 className="font-semibold">
        <Link href={`/profile/${friend.toLowerCase()}`} className="hover:underline">
          {friend}
        </Link>
      </h3>
      <p className="text-sm text-neutral-400">
        {song} · {artist}
      </p>
    </div>

    <div className="flex gap-2">
      <button
        onClick={() => toggle("fire")}
        className={`rounded-full px-3 py-1 text-sm ${
          reaction === "fire" ? "bg-orange-500 text-black" : "bg-neutral-800"
        }`}
      >
        🔥
      </button>
      <button
        onClick={() => toggle("thumbsdown")}
        className={`rounded-full px-3 py-1 text-sm ${
          reaction === "thumbsdown" ? "bg-blue-500 text-black" : "bg-neutral-800"
        }`}
      >
        👎
      </button>
            <button
        onClick={() => toggle("like")}
        className={`rounded-full px-3 py-1 text-sm ${
        reaction === "like" ? "bg-pink-500 text-black" : "bg-neutral-800"        }`}
      >
        ❤️
      </button>
    </div>
  </div>
);
}