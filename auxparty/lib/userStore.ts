// lib/userStore.ts
// Firestore layout:
//   users/{spotifyId}                  -> profile
//   users/{spotifyId}/reactions/{id}   -> reactions this user RECEIVED
import { db } from "./firebaseAdmin";

export type StoredSong = {
  id: string;
  title: string;
  artist: string;
  cover: string | null;
};

export type StoredProfile = {
  id: string; // Spotify user id
  name: string;
  avatar: string | null;
  followers: number;
  likedSongs: StoredSong[];
};

export type StoredReaction = {
  id: string;
  from: string;
  emoji: string;
  song: string;
  artist: string;
  createdAt: number;
};

// Called when someone signs in with Spotify
export async function saveProfile(p: StoredProfile) {
  await db
    .collection("users")
    .doc(p.id)
    .set(
      { ...p, nameLower: p.name.toLowerCase(), updatedAt: Date.now() },
      { merge: true }
    );
}

// Friends are looked up by name (what the feed knows), falling back to id
export async function findProfileByName(
  name: string
): Promise<StoredProfile | null> {
  const snap = await db
    .collection("users")
    .where("nameLower", "==", name.toLowerCase())
    .limit(1)
    .get();

  if (!snap.empty) return snap.docs[0].data() as StoredProfile;

  const byId = await db.collection("users").doc(name).get();
  return byId.exists ? (byId.data() as StoredProfile) : null;
}

export async function getReactions(
  userId: string,
  max = 20
): Promise<StoredReaction[]> {
  const snap = await db
    .collection("users")
    .doc(userId)
    .collection("reactions")
    .orderBy("createdAt", "desc")
    .limit(max)
    .get();

  return snap.docs.map((d) => ({
    ...(d.data() as Omit<StoredReaction, "id">),
    id: d.id,
  }));
}

// Used by the "react to a song" button once you build it
export async function addReaction(
  toUserId: string,
  r: Omit<StoredReaction, "id" | "createdAt">
) {
  await db
    .collection("users")
    .doc(toUserId)
    .collection("reactions")
    .add({ ...r, createdAt: Date.now() });
}
