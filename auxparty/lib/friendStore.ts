import { randomBytes, randomInt } from "crypto";
import { db } from "./firebaseAdmin";
import { saveProfile, type StoredProfile } from "./userStore";
import type { Me } from "./session";

const CODE_TTL = 10 * 60 * 1000; // codes last 10 minutes, one use
const LINK_TTL = 7 * 24 * 60 * 60 * 1000; // links last 7 days, reusable
const MAX_FAILED = 5; // wrong tries allowed...
const FAIL_WINDOW = 10 * 60 * 1000; // ...per 10 minutes

type Invite = {
  type: "code" | "link";
  ownerId: string;
  ownerName: string;
  createdAt: number;
  expiresAt: number;
  used: boolean;
};

export class InviteError extends Error {
  constructor(public reason: "invalid" | "self") {
    super(reason);
  }
}

// Make sure the user has a profile document (so friends can show their name)
export async function ensureProfile(me: Me) {
  const snap = await db.collection("users").doc(me.id).get();
  if (snap.exists) return;

  await saveProfile({
    id: me.id,
    name: me.name,
    avatar: me.avatar,
    followers: 0,
    likedSongs: [],
  });
}

// ---------- Creating invites ----------

export async function createCodeInvite(me: Me) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const ref = db.collection("invites").doc(`c_${code}`);
    const expiresAt = Date.now() + CODE_TTL;

    // Never reuse a code that is still active
    const created = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists && (snap.data() as Invite).expiresAt > Date.now()) {
        return false;
      }
      const invite: Invite = {
        type: "code",
        ownerId: me.id,
        ownerName: me.name,
        createdAt: Date.now(),
        expiresAt,
        used: false,
      };
      tx.set(ref, invite);
      return true;
    });

    if (created) return { code, expiresAt };
  }

  throw new Error("Could not create a code");
}

export async function createLinkInvite(me: Me) {
  const id = randomBytes(9).toString("base64url");
  const expiresAt = Date.now() + LINK_TTL;

  const invite: Invite = {
    type: "link",
    ownerId: me.id,
    ownerName: me.name,
    createdAt: Date.now(),
    expiresAt,
    used: false,
  };
  await db.collection("invites").doc(`l_${id}`).set(invite);

  return { id, expiresAt };
}

// ---------- Redeeming invites ----------

export async function redeemInvite(docId: string, redeemer: Me) {
  const ref = db.collection("invites").doc(docId);

  // A transaction makes sure a one-time code can only be used once,
  // even if two people enter it at the same moment
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new InviteError("invalid");

    const invite = snap.data() as Invite;
    const now = Date.now();

    if (invite.expiresAt <= now || (invite.type === "code" && invite.used)) {
      throw new InviteError("invalid");
    }
    if (invite.ownerId === redeemer.id) throw new InviteError("self");

    // Friendship is saved on both sides
    tx.set(
      db.collection("users").doc(invite.ownerId).collection("friends").doc(redeemer.id),
      { since: now }
    );
    tx.set(
      db.collection("users").doc(redeemer.id).collection("friends").doc(invite.ownerId),
      { since: now }
    );

    if (invite.type === "code") {
      tx.update(ref, { used: true, usedBy: redeemer.id, usedAt: now });
    }

    return { ownerId: invite.ownerId, ownerName: invite.ownerName };
  });
}

// ---------- Limiting wrong guesses ----------

export async function isRateLimited(userId: string) {
  const snap = await db.collection("redeemAttempts").doc(userId).get();
  if (!snap.exists) return false;

  const d = snap.data() as { count: number; resetAt: number };
  return d.resetAt > Date.now() && d.count >= MAX_FAILED;
}

export async function recordFailedAttempt(userId: string) {
  const ref = db.collection("redeemAttempts").doc(userId);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const d = snap.data() as { count: number; resetAt: number } | undefined;

    if (!d || d.resetAt <= Date.now()) {
      tx.set(ref, { count: 1, resetAt: Date.now() + FAIL_WINDOW });
    } else {
      tx.update(ref, { count: d.count + 1 });
    }
  });
}

// ---------- Friends list + now playing ----------

export async function listFriends(userId: string) {
  const snap = await db
    .collection("users")
    .doc(userId)
    .collection("friends")
    .get();

  if (snap.empty) return [];

  const refs = snap.docs.map((d) => db.collection("users").doc(d.id));
  const docs = await db.getAll(...refs);

  return docs
    .filter((d) => d.exists)
    .map((d) => {
      const p = d.data() as StoredProfile & {
        nowPlaying?: { song: string; artist: string };
      };
      return {
        id: d.id,
        name: p.name,
        avatar: p.avatar ?? null,
        song: p.nowPlaying?.song ?? "",
        artist: p.nowPlaying?.artist ?? "",
      };
    });
}

// Saves what you're playing (or last played) so your friends can see it.
// Runs whenever you load your feed.
export async function updateNowPlaying(me: Me) {
  const headers = { Authorization: `Bearer ${me.token}` };
  let song = "";
  let artist = "";

  try {
    const cur = await fetch(
      "https://api.spotify.com/v1/me/player/currently-playing",
      { headers, cache: "no-store" }
    );

    if (cur.status === 200) {
      const j = await cur.json();
      if (j?.item) {
        song = j.item.name ?? "";
        artist =
          j.item.artists?.map((a: { name: string }) => a.name).join(", ") ??
          j.item.show?.name ??
          "";
      }
    }

    if (!song) {
      const rec = await fetch(
        "https://api.spotify.com/v1/me/player/recently-played?limit=1",
        { headers, cache: "no-store" }
      );
      if (rec.ok) {
        const j = await rec.json();
        const t = j?.items?.[0]?.track;
        if (t) {
          song = t.name ?? "";
          artist = t.artists?.map((a: { name: string }) => a.name).join(", ") ?? "";
        }
      }
    }
  } catch (err) {
    console.error("Could not read now playing:", err);
    return;
  }

  if (!song) return;

  await db
    .collection("users")
    .doc(me.id)
    .set({ nowPlaying: { song, artist, updatedAt: Date.now() } }, { merge: true });
}
