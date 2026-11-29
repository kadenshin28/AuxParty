"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const AVATAR_SIZE = 256; // saved pictures are shrunk to 256x256

// Center-crops to a square and shrinks, so it fits in browser storage
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = AVATAR_SIZE;
      canvas.height = AVATAR_SIZE;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas not supported"));
        return;
      }

      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        AVATAR_SIZE,
        AVATAR_SIZE
      );

      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };

    img.src = url;
  });
}

export default function SetupPage() {
  const router = useRouter();

  const [hostName, setHostName] = useState("");
  const [spotifyConnected, setSpotifyConnected] = useState(false);
  const [profilePicture, setProfilePicture] = useState("");
  const [connectError, setConnectError] = useState("");

  // Restore what was typed before leaving to connect Spotify
  // (or what was saved last time)
 const [restored, setRestored] = useState(false);

// Restore what was typed before leaving for Spotify (or saved last time)
useEffect(() => {
  try {
    const draft = JSON.parse(localStorage.getItem("setupDraft") || "null");
    setHostName(draft?.hostName ?? localStorage.getItem("username") ?? "");
    setProfilePicture(
      draft?.profilePicture ?? localStorage.getItem("profilePicture") ?? ""
    );
  } catch {
    // ignore broken saved data
  }
  setRestored(true);
}, []);

// Save the draft whenever it changes, so nothing is lost
useEffect(() => {
  if (!restored) return; // don't overwrite the draft before it's loaded
  try {
    localStorage.setItem(
      "setupDraft",
      JSON.stringify({ hostName, profilePicture })
    );
  } catch {
    // storage full or blocked
  }
}, [restored, hostName, profilePicture]);
  // Check Spotify connection
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    // Came back from Spotify successfully
    if (params.get("spotify") === "connected") setSpotifyConnected(true);

    // Came back from Spotify with a problem
    const err = params.get("error");
    if (err === "denied") {
      setConnectError("You declined access. Press Connect Spotify to try again.");
    } else if (err === "state") {
      setConnectError(
        "The sign-in didn't match. Open the app at http://127.0.0.1:3000 (not localhost) and try again."
      );
    } else if (err === "token") {
      setConnectError(
        "Spotify rejected the sign-in. Check SPOTIFY_CLIENT_SECRET and the redirect URI."
      );
    }

    // Already connected from an earlier visit
    fetch("/api/spotify/status")
      .then((r) => r.json())
      .then((d) => {
        if (!d.connected) return;
        setSpotifyConnected(true);

        // Finished setup before: go straight to the feed
        if (
          localStorage.getItem("username") &&
          localStorage.getItem("profilePicture")
        ) {
          router.replace("/feed");
        }
      })
      .catch(() => {});
  }, [router]);
  // Handle profile picture upload
  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      alert("Image must be smaller than 20MB.");
      return;
    }

    try {
      setProfilePicture(await resizeImage(file));
    } catch {
      alert("Couldn't read that image. Try a JPG or PNG.");
    }
  }

  // Keep the form when the browser leaves for Spotify
  function saveDraft() {
    try {
      localStorage.setItem(
        "setupDraft",
        JSON.stringify({ hostName, profilePicture })
      );
    } catch {
      // storage full or blocked: continue without a draft
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!hostName.trim() || !spotifyConnected || !profilePicture) {
      return;
    }

    try {
      localStorage.setItem("username", hostName.trim());
      localStorage.setItem("profilePicture", profilePicture);
      localStorage.removeItem("setupDraft");
    } catch {
      // storage unavailable: still continue
    }

    router.push("/feed");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#09090f] px-5 py-12 text-white">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="text-center mb-10">
            <img
              src="/auxparty-logo.png"
              alt="AuxParty Logo"
              className="mx-auto w-30 h-30 object-contain mb-6"
            />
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
                <div className="w-40 h-40 rounded-full overflow-hidden border-2 border-white/10 bg-[#0c0c14] flex items-center justify-center transition group-hover:border-purple-500">
                  {profilePicture ? (
                    <img
                      src={profilePicture}
                      alt="Profile preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-6xl text-neutral-500">+</span>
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
              onClick={saveDraft}
              className={`flex items-center justify-center gap-3 w-full rounded-xl border py-3.5 font-semibold transition ${
                spotifyConnected
                  ? "border-green-500/30 bg-green-500/10 text-green-400"
                  : "border-white/10 bg-white/5 hover:bg-white/10 text-gray-200"
              }`}
            >
              <span className="text-green-500 text-xl">●</span>

              {spotifyConnected ? "Spotify Connected ✓" : "Connect Spotify"}
            </a>

            {/* Create Party */}
            <button
              type="submit"
              disabled={!hostName.trim() || !spotifyConnected || !profilePicture}
              className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 py-4 font-bold text-white shadow-lg shadow-purple-500/20 transition duration-200 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100 hover:scale-[1.02] active:scale-[0.98]"
            >
              Create your party →
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
