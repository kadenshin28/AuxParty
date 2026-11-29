"use client";

import { useEffect, useState } from "react";
import NowPlaying from "./NowPlaying";
import RecentlyPlayed from "./RecentlyPlayed";
import AddFriends from "./AddFriends";
import Explore from "./Explore";
import { friends as initialFriends } from "../lib/friends";
import ProfileStats from "./ProfileStats";
import {
  HomeIcon,
  FriendsIcon,
  ExploreIcon,
  InboxIcon,
  ProfileIcon,
} from "./NavIcons";

type Friend = {
  name: string;
  song: string;
  artist: string;
};

type Page = "home" | "friends" | "explore" | "inbox" | "profile";

const navigation = [
  { id: "home", label: "Home", icon: HomeIcon },
  { id: "friends", label: "Friends", icon: FriendsIcon },
  { id: "explore", label: "Explore", icon: ExploreIcon },
  { id: "inbox", label: "Inbox", icon: InboxIcon },
  { id: "profile", label: "Profile", icon: ProfileIcon },
] as const;

export default function Feed() {
  const [friends, setFriends] = useState<Friend[]>(initialFriends);
  const [page, setPage] = useState<Page>("home");
  const [me, setMe] = useState<{ name: string; avatar: string | null } | null>(null);

  
useEffect(() => {
  async function loadFeed() {
    try {
      const res = await fetch("/api/feed", { cache: "no-store" });
      if (res.ok) setFriends(await res.json());
    } catch {
      console.error("Failed to load feed");
    }
  }

  async function loadProfile() {
    try {
      const res = await fetch("/api/friends/me", { cache: "no-store" });
      const spotify = res.ok ? await res.json() : null;
      const live = spotify?.source === "spotify";

      setMe({
        name:
          localStorage.getItem("username") ||
          (live ? spotify.name : "") ||
          "Your profile",
        avatar:
          localStorage.getItem("profilePicture") ||
          (live ? spotify.avatar : null),
      });
    } catch {
      console.error("Failed to load profile");
    }
  }

  loadFeed();
  loadProfile();
}, []);


 return (
  <main className="min-h-screen bg-[#09090f] pb-24 text-white">
    {/* Header */}
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#09090f]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
        <img
          src="/auxparty-logo.png"
          alt="AuxParty"
          className="h-25 w-auto object-contain"
        />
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
        {page === "explore" && <Explore />}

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
            {/* Profile Card */}
         <div className="flex items-center gap-5">
                      {me?.avatar ? (
                        <img
                          src={me.avatar}
                          alt={me.name}
                          className="h-24 w-24 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-4xl font-bold">
                          {(me?.name ?? "U").charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold">
                          {me?.name ?? "Your profile"}
                        </h3>
                      </div>
                    </div>

            {/* Stats */}
            <ProfileStats />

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
      const Icon = item.icon;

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
          <Icon
            active={active}
            className={`h-6 w-6 transition ${active ? "scale-110" : ""}`}
          />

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
