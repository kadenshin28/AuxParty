"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { friends } from "../../../lib/friends";

function ProfileDetails() {
  const params = useParams<{ username: string }>();

  const friend = friends.find(
    (f) => f.name.toLowerCase() === params.username
  );

  if (!friend) {
    return (
      <main>
        <h1>Friend not found</h1>
        <Link href="/feed">Back to feed</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>{friend.name}</h1>
      <p>
        Now playing: {friend.song} · {friend.artist}
      </p>
      <Link href="/feed">Back to feed</Link>
    </main>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <ProfileDetails />
    </Suspense>
  );
}