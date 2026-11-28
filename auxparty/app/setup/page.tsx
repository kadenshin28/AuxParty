
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SetupPage() {
  const router = useRouter();

  const [hostName, setHostName] = useState("");
  const [spotifyConnected, setSpotifyConnected] = useState(false);
  const [profilePicture, setProfilePicture] = useState("");

  // Check Spotify connection
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("spotify") === "connected") {
      setSpotifyConnected(true);
    }
  }, []);

  // Handle profile picture upload
  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Image must be smaller than 2MB.");
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setProfilePicture(reader.result);
      }
    };

    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!hostName.trim() || !spotifyConnected || !profilePicture) {
      return;
    }

    const code = Math.random().toString(36).slice(2, 8).toUpperCase();

    // Temporarily save profile picture for the next page
    sessionStorage.setItem("profilePicture", profilePicture);

    router.push(
      `/party/${code}?name=${encodeURIComponent(hostName)}`
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#09090f] px-5 py-12 text-white">

      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-10">

          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 mb-6 shadow-lg shadow-purple-500/20">
            <span className="text-3xl">♫</span>
          </div>

          <h1 className="text-4xl font-bold tracking-tight mb-3">
            Join the party<span className="text-purple-400">.</span>
          </h1>

          <p className="text-gray-400 text-sm">
            See what you and your friends are listening to.
          </p>

        </div>

        {/* Setup Card */}
        <div className="bg-[#15151f] border border-white/10 rounded-3xl p-7 shadow-2xl">

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Profile Picture Upload */}
            <div className="flex flex-col items-center">

              <label className="block text-sm font-semibold mb-4 text-gray-200">
                Profile picture
              </label>

              <label className="relative group cursor-pointer">

                <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-white/10 bg-[#0c0c14] flex items-center justify-center transition group-hover:border-purple-500">

                  {profilePicture ? (
                    <img
                      src={profilePicture}
                      alt="Profile preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl text-neutral-500">
                      +
                    </span>
                  )}

                </div>

                <div className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-purple-600 border-4 border-[#15151f] flex items-center justify-center text-white">
                  <span className="text-lg">+</span>
                </div>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />

              </label>

              <p className="text-xs text-gray-500 mt-3">
                {profilePicture
                  ? "Click to change your picture"
                  : "Upload a picture"}
              </p>

            </div>

            {/* Name Input */}
            <div>

              <label className="block text-sm font-semibold mb-2 text-gray-200">
                Your name
              </label>

              <input
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="DJ Kaden"
                required
                maxLength={25}
                className="w-full bg-[#0c0c14] border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
              />

              <p className="text-xs text-gray-500 mt-2">
                What should everyone call you?
              </p>

            </div>

            {/* Spotify Connection */}
            <a
              href="/api/spotify/login"
              className={`flex items-center justify-center gap-3 w-full rounded-xl border py-3.5 font-semibold transition ${
                spotifyConnected
                  ? "border-green-500/30 bg-green-500/10 text-green-400"
                  : "border-white/10 bg-white/5 hover:bg-white/10 text-gray-200"
              }`}
            >
              <span className="text-green-500 text-xl">●</span>

              {spotifyConnected
                ? "Spotify Connected ✓"
                : "Connect Spotify"}
            </a>

            {/* Create Party */}
            <button
              type="submit"
              disabled={
                !hostName.trim() ||
                !spotifyConnected ||
                !profilePicture
              }
              className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 py-4 font-bold text-white shadow-lg shadow-purple-500/20 transition duration-200 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100 hover:scale-[1.02] active:scale-[0.98]"
            >
              Create your party →
            </button>

          </form>

        </div>

        <p className="text-center text-xs text-gray-600 mt-8">
          Your music. Your people. Your party.
        </p>

      </div>
    </main>
  );
}
