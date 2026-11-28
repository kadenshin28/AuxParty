"use client";

import { useEffect, useState } from "react";
import NowPlaying from "./NowPlaying";
import RecentlyPlayed from "./RecentlyPlayed";
import AddFriends from "./AddFriends";
import { friends as initialFriends } from "../lib/friends";

type Friend = {
  name: string;
  song: string;
  artist: string;
};

type Page = "home" | "friends" | "explore" | "inbox" | "profile";

const navigation = [
  { id: "home", label: "Home", icon: "🏠︎" },
  { id: "friends", label: "Friends", icon: "♧" },
  { id: "explore", label: "Explore", icon: "⌕" },
  { id: "inbox", label: "Inbox", icon: "✉" },
  { id: "profile", label: "Profile", icon: "○" },
] as const;

export default function Feed() {
  const [friends, setFriends] = useState<Friend[]>(initialFriends);
  const [page, setPage] = useState<Page>("home");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/feed");
        if (res.ok) {
          setFriends(await res.json());
        }
      } catch {
        // network hiccup: keep showing the last data
      }
    }

    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  return (
    <main className="min-h-screen bg-[#09090f] pb-24 text-white">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#09090f]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <h1 className="text-xl font-bold tracking-tight">AuxParty</h1>
        </div>
      </header>

      {/* Page Content */}
      <div className="mx-auto max-w-2xl px-5 py-6">
        {/* HOME */}
        {page === "home" && (
          <section>
            <div className="mb-8">
              <h2 className="mt-2 text-3xl font-bold">Your feed</h2>
              <p className="mt-2 text-sm text-neutral-400">
                See what your friends are listening to
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {friends.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#15151f] p-8 text-center">
                  <div className="mb-4 text-4xl">♫</div>
                  <h3 className="font-semibold">Your feed is empty</h3>
                  <p className="mt-2 text-sm text-neutral-400">
                    Add friends to see what they are listening to.
                  </p>
                  <button
                    onClick={() => setPage("friends")}
                    className="mt-5 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold hover:bg-purple-500"
                  >
                    Add friends
                  </button>
                </div>
              ) : (
                friends.map((f, index) => (
                  <div
                    key={`${f.name}-${index}`}
                    className="rounded-2xl border border-white/10 bg-[#15151f] p-4 transition hover:border-purple-500/30"
                  >
                    <NowPlaying
                      friend={f.name}
                      song={f.song}
                      artist={f.artist}
                    />
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* FRIENDS */}
        {page === "friends" && (
          <section>
            <div className="mb-8">
              <p className="text-sm font-medium text-purple-400">
                YOUR COMMUNITY
              </p>
              <h2 className="mt-2 text-3xl font-bold">Add friends</h2>
              <p className="mt-2 text-sm text-neutral-400">
                Add people and share your music.
              </p>
            </div>

            <AddFriends />

            <div className="mt-8">
              <h3 className="mb-4 text-lg font-semibold">Your friends</h3>

              <div className="flex flex-col gap-3">
                {friends.map((f, index) => (
                  <div
                    key={`${f.name}-${index}`}
                    className="rounded-xl border border-white/10 bg-[#15151f] p-4"
                  >
                    <p className="font-semibold">{f.name}</p>
                    <p className="mt-1 text-sm text-neutral-400">
                      {f.song} · {f.artist}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* EXPLORE */}
        {page === "explore" && (
          <section>
            <div className="mb-8">
              <p className="text-sm font-medium text-purple-400">DISCOVER</p>
              <h2 className="mt-2 text-3xl font-bold">Explore</h2>
              <p className="mt-2 text-sm text-neutral-400">
                Find new music and discover what people love.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button className="rounded-2xl border border-white/10 bg-gradient-to-br from-purple-900 to-[#15151f] p-5 text-left transition hover:scale-[1.02]">
                <span className="text-3xl">♫</span>
                <h3 className="mt-6 font-bold">Popular music</h3>
                <p className="mt-1 text-xs text-neutral-400">
                  Discover trending songs
                </p>
              </button>

              <button className="rounded-2xl border border-white/10 bg-gradient-to-br from-pink-900 to-[#15151f] p-5 text-left transition hover:scale-[1.02]">
                <span className="text-3xl">♡</span>
                <h3 className="mt-6 font-bold">New artists</h3>
                <p className="mt-1 text-xs text-neutral-400">
                  Find your next favorite
                </p>
              </button>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-[#15151f] p-6">
              <h3 className="font-semibold">Music discovery</h3>
              <p className="mt-2 text-sm text-neutral-400">
                Explore music your friends are listening to and find something
                new.
              </p>
              <button
                onClick={() => setPage("home")}
                className="mt-4 text-sm font-semibold text-purple-400 hover:text-purple-300"
              >
                Browse your feed →
              </button>
            </div>
          </section>
        )}

        {/* INBOX */}
        {page === "inbox" && (
          <section>
            <div className="mb-8">
              <p className="text-sm font-medium text-purple-400">MESSAGES</p>
              <h2 className="mt-2 text-3xl font-bold">Inbox</h2>
              <p className="mt-2 text-sm text-neutral-400">
                Connect with your music friends.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#15151f] p-8 text-center">
              <div className="mb-4 text-4xl">✉</div>
              <h3 className="font-semibold">No messages yet</h3>
              <p className="mt-2 text-sm text-neutral-400">
                Your conversations will show up here.
              </p>
            </div>
          </section>
        )}

        {/* PROFILE */}
        {page === "profile" && (
          <section>
            <div className="mb-8">
              <p className="text-sm font-medium text-purple-400">
                YOUR ACCOUNT
              </p>
              <h2 className="mt-2 text-3xl font-bold">Profile</h2>
              <p className="mt-2 text-sm text-neutral-400">
                Your music, your activity.
              </p>
            </div>

            {/* Profile Card */}
            <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-2xl font-bold">
                  U
                </div>

                <div>
                  <h3 className="text-lg font-bold">Your profile</h3>
                  <p className="text-sm text-neutral-400">Music lover</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#0c0c14] p-4">
                  <p className="text-2xl font-bold">{friends.length}</p>
                  <p className="mt-1 text-xs text-neutral-400">Friends</p>
                </div>

                <div className="rounded-xl bg-[#0c0c14] p-4">
                  <p className="text-2xl font-bold">0</p>
                  <p className="mt-1 text-xs text-neutral-400">Reactions</p>
                </div>
              </div>
            </div>

            {/* Your Reactions */}
            <div className="mt-8">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xl font-bold">Your Reactions</h3>
                <span className="text-xs text-neutral-500">Your activity</span>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#15151f] p-6 text-center">
                <div className="mb-3 text-3xl">❤️</div>
                <h4 className="font-semibold">No reactions yet</h4>
                <p className="mt-2 text-sm text-neutral-400">
                  Songs you react to in your feed will appear here.
                </p>
              </div>
            </div>

            {/* Recently Played */}
            <RecentlyPlayed />
          </section>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-[#111118]/95 backdrop-blur-xl">
        <div className="mx-auto grid max-w-2xl grid-cols-5 px-2 pb-[env(safe-area-inset-bottom)]">
          {navigation.map((item) => {
            const active = page === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-3 transition ${
                  active
                    ? "text-purple-400"
                    : "text-neutral-500 hover:text-neutral-300"
                }`}
              >
                <span className={`text-2xl ${active ? "scale-110" : ""}`}>
                  {item.icon}
                </span>

                <span className="text-[10px] font-medium">{item.label}</span>

                {active && (
                  <span className="absolute bottom-0 h-0.5 w-8 rounded-full bg-purple-500" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </main>
  );
}
