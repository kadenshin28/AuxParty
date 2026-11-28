"use client";

import { useEffect, useState } from "react";

const CODE_LIFETIME_SECONDS = 10 * 60;

function makeCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(n).padStart(6, "0");
}

export default function AddFriends() {
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [entered, setEntered] = useState("");
  const [message, setMessage] = useState("");

  // Countdown: runs once per second while a code is active
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  function generateLink() {
    const id = Math.random().toString(36).slice(2, 8);
    setInviteLink(`${window.location.origin}/invite/${id}`);
    setCopied(false);
  }

  async function copyLink() {
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function generateCode() {
    setCode(makeCode());
    setSecondsLeft(CODE_LIFETIME_SECONDS);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(entered)) {
      setMessage("Enter a 6-digit code.");
      return;
    }
    setMessage(`Friend request sent (demo) for code ${entered}`);
    setEntered("");
  }

  const expired = code !== "" && secondsLeft === 0;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-8">
      {/* Invite link */}
      <section className="rounded-2xl bg-[#15151f] p-5">
        <h2 className="mb-1 font-semibold">Your invite link</h2>
        <p className="mb-3 text-sm text-gray-400">
          Share this link with your friends
        </p>
        {inviteLink ? (
          <div className="flex gap-2">
            <input
              readOnly
              value={inviteLink}
              className="min-w-0 flex-1 rounded-lg bg-[#0c0c14] px-3 py-2 text-sm"
            />
            <button
              onClick={copyLink}
              className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        ) : (
          <button
            onClick={generateLink}
            className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold"
          >
            Generate link
          </button>
        )}
      </section>

      {/* One-time code */}
      <section className="rounded-2xl bg-[#15151f] p-5">
        <h2 className="mb-1 font-semibold">One-time friend code</h2>
        {code && !expired ? (
          <>
            <p className="my-3 text-4xl font-bold tracking-widest">
              {code.slice(0, 3)} {code.slice(3)}
            </p>
            <p className="text-sm text-gray-400">
              Expires in {minutes}:{seconds} · One time use only
            </p>
          </>
        ) : (
          <button
            onClick={generateCode}
            className="mt-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold"
          >
            {expired ? "Code expired, make a new one" : "Generate code"}
          </button>
        )}
      </section>

      {/* Enter a friend's code */}
      <section className="rounded-2xl bg-[#15151f] p-5">
        <h2 className="mb-3 font-semibold">Enter a friend's code</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            value={entered}
            onChange={(e) => setEntered(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter 6-digit code"
            className="rounded-lg bg-[#0c0c14] px-3 py-2"
          />
          <button
            type="submit"
            className="rounded-lg bg-gradient-to-r from-purple-600 to-pink-500 py-2 font-semibold"
          >
            Send Friend Request
          </button>
          {message && <p className="text-sm text-gray-400">{message}</p>}
        </form>
      </section>
    </div>
  );
}