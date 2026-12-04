import { prompts, type Prompt } from "./prompts";
import { buildArtistDeck, fallbackArtistDeck } from "./artistDeck";
import { buildGenreDeck } from "./genreDeck";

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

// rarer picks are worth more: unique = 100, shared by 2 = 50, 3+ = 25
export function scoreRound(subs: Record<string, { name: string; artist: string }>) {
  const key = (t: { name: string; artist: string }) => `${t.name}|${t.artist}`.toLowerCase();
  const counts: Record<string, number> = {};
  for (const t of Object.values(subs)) counts[key(t)] = (counts[key(t)] ?? 0) + 1;

  const out: Record<string, { points: number; shared: number }> = {};
  for (const [pid, t] of Object.entries(subs)) {
    const n = counts[key(t)];
    out[pid] = { points: n === 1 ? 100 : n === 2 ? 50 : 25, shared: n };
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