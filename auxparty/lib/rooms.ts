import { prompts, type Prompt } from "./prompts";
import { buildArtistDeck, fallbackArtistDeck } from "./artistDeck";
import { buildGenreDeck } from "./genreDeck";
import { PLAYS_LOW, PLAYS_HIGH } from "./config";

export function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export function pickPrompt(used: string[], category: string = "mixed"): Prompt {
  const inCategory = category === "mixed" ? prompts : prompts.filter((p) => p.category === category);
  const base = inCategory.length ? inCategory : prompts;
  const left = base.filter((p) => !used.includes(p.text));
  const pool = left.length ? left : base;
  return pool[Math.floor(Math.random() * pool.length)];
}

type Sub = {
  name: string;
  artist: string;
  plays?: number | null;
  popularity?: number | null;
};

// the rarer the song is globally, the more it's worth (10 to 200 points)
export function scoreRound(subs: Record<string, Sub>) {
  const key = (t: Sub) => `${t.name}|${t.artist}`.toLowerCase();
  const counts: Record<string, number> = {};
  for (const t of Object.values(subs)) counts[key(t)] = (counts[key(t)] ?? 0) + 1;

  const clamp = (n: number) => Math.round(Math.min(200, Math.max(10, n)));
  const out: Record<string, { points: number; shared: number; plays: number | null }> = {};

  for (const [pid, t] of Object.entries(subs)) {
    const n = counts[key(t)];
    let points: number;

    if (typeof t.plays === "number") {
      // global play count, on a log scale between PLAYS_LOW and PLAYS_HIGH
      const lo = Math.log10(PLAYS_LOW);
      const hi = Math.log10(PLAYS_HIGH);
      const x = (Math.log10(Math.max(t.plays, 1)) - lo) / (hi - lo); // 0 = rare, 1 = huge
      points = clamp(200 - x * 190);
    } else if (typeof t.popularity === "number") {
      // Spotify popularity (0-100), if your app still gets it
      points = clamp(10 + (100 - t.popularity) * 1.9);
    } else {
      // fallback: how many players in this room picked the same song
      points = n === 1 ? 100 : n === 2 ? 50 : 25;
    }

    out[pid] = { points, shared: n, plays: typeof t.plays === "number" ? t.plays : null };
  }
  return out;
}

export async function makeDeck(
  category: string,
  artist: string | null,
  count: number
): Promise<Prompt[]> {
  let deck: Prompt[] = [];
  try {
    if (artist) deck = await buildArtistDeck(artist, count);
    else if (category !== "niche") deck = await buildGenreDeck(category, count);
  } catch (e) {
    console.error("Deck generation failed", e);
    if (artist) deck = fallbackArtistDeck(artist, count); // stays about this artist only
  }

  // top up from the hand-written list (never used for artist games)
  if (!artist) {
    const used = deck.map((p) => p.text);
    while (deck.length < count) {
      const p = pickPrompt(used, category);
      deck.push(p);
      used.push(p.text);
    }
  }
  return JSON.parse(JSON.stringify(deck)); // Firestore rejects undefined values
}