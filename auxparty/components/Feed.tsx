"use client";

import { useState } from "react";
import NowPlaying from "./NowPlaying";
import { friends as initialFriends } from "../lib/friends";

export default function Feed() {
  const [friends, setFriends] = useState(initialFriends);
  const [name, setName] = useState("");
  const [song, setSong] = useState("");
  const [artist, setArtist] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !song || !artist) {
      return;
    }
    setFriends([...friends, { name, song, artist }]);
    setName("");
    setSong("");
    setArtist("");
  }

 return (
  <div>
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">Add a friend</h2>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name"
        className="rounded-lg bg-neutral-800 px-3 py-2 placeholder:text-neutral-500"
      />
      <input
        value={song}
        onChange={(e) => setSong(e.target.value)}
        placeholder="Song"
        className="rounded-lg bg-neutral-800 px-3 py-2 placeholder:text-neutral-500"
      />
      <input
        value={artist}
        onChange={(e) => setArtist(e.target.value)}
        placeholder="Artist"
        className="rounded-lg bg-neutral-800 px-3 py-2 placeholder:text-neutral-500"
      />
      <button
        type="submit"
        className="rounded-lg bg-green-500 px-3 py-2 font-semibold text-black hover:bg-green-400"
      >
        Add
      </button>
    </form>

    <div className="mt-6 flex flex-col gap-3">
      {friends.map((f) => (
        <NowPlaying key={f.name} friend={f.name} song={f.song} artist={f.artist} />
      ))}
    </div>
  </div>
);
}