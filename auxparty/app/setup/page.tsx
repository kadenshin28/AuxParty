"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SetupPage() {
  const router = useRouter();
  const [partyName, setPartyName] = useState("");
  const [hostName, setHostName] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!partyName) {
      return;
    }
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
router.push(
  `/party/${code}?name=${encodeURIComponent(partyName)}&host=${encodeURIComponent(hostName)}`
);  }

  return (
    <main>
      <h1>Join The Party</h1>
      <form onSubmit={handleSubmit}>
        <p>Choose a name for your party.</p>
        <input
          value={partyName}
          onChange={(e) => setPartyName(e.target.value)}
          placeholder="Kaden's func"
        />

        <h2>Add to the set</h2>
        <p>Type your name below.</p>
        <input
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          placeholder="DJ Kaden"
        />

        <button type="submit">Create party</button>
      </form>
    </main>
  );
}