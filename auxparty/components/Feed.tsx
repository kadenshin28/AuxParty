"use client";

import { useEffect, useState } from "react";
import RecentlyPlayed from "./RecentlyPlayed";
import Explore from "./Explore";
import ProfileStats from "./ProfileStats";
import Game from "./Game";
import { HomeIcon, ExploreIcon, ProfileIcon } from "./NavIcons";

type Page = "play" | "explore" | "profile";

const navigation = [
  { id: "play", label: "Play", icon: HomeIcon }, // swap in a PlayIcon later
  { id: "explore", label: "Explore", icon: ExploreIcon },
  { id: "profile", label: "Profile", icon: ProfileIcon },
] as const;

export default function Feed() {
  const [page, setPage] = useState<Page>("play");
  const [me, setMe] = useState<{ name: string; avatar: string | null } | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        // TODO: move this route to /api/me since /api/friends is going away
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

    loadProfile();
  }, []);

  return (
    <main className="min-h-screen bg-[#09090f] pb-24 text-white">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#09090f]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <img
            src="/auxparty-logo.png"
            alt="AuxParty"
            className="h-25 w-auto object-contain"
          />
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-5 py-6">
        {page === "play" && <Game />}

        {page === "explore" && <Explore />}

        {page === "profile" && (
          <section>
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

            <ProfileStats />
            <RecentlyPlayed />
          </section>
        )}
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-[#111118]/95 backdrop-blur-xl">
        <div className="mx-auto grid max-w-2xl grid-cols-3 px-2 pb-[env(safe-area-inset-bottom)]">
          {navigation.map((item) => {
            const active = page === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-3 transition ${
                  active ? "text-purple-400" : "text-neutral-500 hover:text-neutral-300"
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