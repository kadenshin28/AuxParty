import type { Prompt, Rule } from "./prompts";
import { searchTracksRaw } from "./spotifyApp";
import { checkTrack, cleanTitle } from "./rules";

export const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

type Candidate = { kind: string; text: string; rules: Rule[]; min: number };

const STOP = new Set([
  "the", "and", "for", "you", "your", "with", "from", "feat", "remix", "version", "live",
  "remastered", "edit", "that", "this", "are", "not", "but", "all", "too", "out", "one",
  "get", "got", "its", "can", "has", "was", "had", "how", "who", "why", "til", "till",
]);

// a random slice of the artist's catalog, different every game (page 0 is always included)
export async function sampleTracks(artist: string, pages = 4): Promise<any[]> {
  const offsets = [0, ...shuffle([10, 20, 30, 40, 50]).slice(0, Math.max(pages - 1, 0))];
  const results = await Promise.all(offsets.map((o) => searchTracksRaw(`artist:"${artist}"`, o)));
  const byId = new Map<string, any>();
  for (const t of results.flat()) {
    if ((t.artists ?? []).some((a: any) => a.name.toLowerCase() === artist.toLowerCase())) {
      byId.set(t.id, t);
    }
  }
  return [...byId.values()];
}

function candidatesFor(A: string, tracks: any[]): Candidate[] {
  const base: Rule = { type: "artists", all: [A] };
  const matches = (rules: Rule[]) => tracks.filter((t) => checkTrack(t, rules) === null).length;
  const out: Candidate[] = [];
  const add = (kind: string, texts: string[], rules: Rule[], min: number) =>
    out.push({ kind, text: pick(texts), rules, min });

  // collaborators who really appear on this artist's songs
  const collabs = new Map<string, number>();
  for (const t of tracks) {
    for (const a of t.artists ?? []) {
      if (a.name.toLowerCase() !== A.toLowerCase()) collabs.set(a.name, (collabs.get(a.name) ?? 0) + 1);
    }
  }
  [...collabs.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 4)
    .forEach(([name]) =>
      add(
        "collab",
        [
          `Name a ${A} song featuring ${name}`,
          `Name a ${A} and ${name} collab`,
          `Name a song where ${A} and ${name} link up`,
        ],
        [{ type: "artists", all: [A, name] }],
        1
      )
    );

  // albums
  const albums = new Map<string, number>();
  for (const t of tracks) {
    if (t.album?.album_type === "compilation") continue;
    const n = cleanTitle(t.album?.name ?? "");
    if (n) albums.set(n, (albums.get(n) ?? 0) + 1);
  }
  [...albums.entries()]
    .filter(([, c]) => c >= 2)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 4)
    .forEach(([n]) =>
      add(
        "album",
        [`Name a song from ${A}'s album "${n}"`, `Name a track off "${n}" by ${A}`],
        [base, { type: "album", name: n }],
        2
      )
    );

  // exact release years
  const years = new Map<number, number>();
  for (const t of tracks) {
    const y = parseInt((t.album?.release_date ?? "").slice(0, 4), 10);
    if (y) years.set(y, (years.get(y) ?? 0) + 1);
  }
  [...years.entries()]
    .filter(([, c]) => c >= 3)
    .forEach(([y]) =>
      add(
        "year",
        [`Name a ${A} song released in ${y}`, `Name a ${A} song from ${y}`],
        [base, { type: "year", from: y, to: y }],
        3
      )
    );

  // words that actually repeat in this artist's titles
  const words = new Map<string, number>();
  for (const t of tracks) {
    const set = new Set(
      cleanTitle(t.name ?? "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w))
    );
    set.forEach((w) => words.set(w, (words.get(w) ?? 0) + 1));
  }
  [...words.entries()]
    .filter(([, c]) => c >= 3)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 3)
    .forEach(([w]) =>
      add(
        "word",
        [`Name a ${A} song with "${w}" in the title`, `Name a ${A} song that has the word "${w}" in its title`],
        [base, { type: "titleWord", words: [w] }],
        3
      )
    );

  // starting letters
  const letters = new Map<string, number>();
  for (const t of tracks) {
    const l = (t.name ?? "").trim().charAt(0).toLowerCase();
    if (/[a-z]/.test(l)) letters.set(l, (letters.get(l) ?? 0) + 1);
  }
  [...letters.entries()]
    .filter(([, n]) => n >= 3)
    .slice(0, 3)
    .forEach(([l]) =>
      add(
        "letter",
        [`Name a ${A} song that starts with the letter ${l.toUpperCase()}`],
        [base, { type: "titleRegex", pattern: `^${l}`, hint: `The title has to start with ${l.toUpperCase()}.` }],
        3
      )
    );

  add("oneword", [`Name a ${A} song with a one-word title`, `Name a ${A} song whose title is a single word`],
    [base, { type: "titleWords", max: 1 }], 2);
  add("long", [`Name a ${A} song longer than 5 minutes`, `Name a ${A} song that runs over 5 minutes`],
    [base, { type: "duration", minSec: 300 }], 1);
  add("short", [`Name a ${A} song under 3 minutes`, `Name a ${A} song shorter than 3 minutes`],
    [base, { type: "duration", maxSec: 180 }], 2);
  add("crowd", [`Name a ${A} song with 3 or more credited artists`],
    [base, { type: "artistCount", min: 3 }], 1);
  add("clean", [`Name a clean (non-explicit) ${A} song`], [base, { type: "explicit", value: false }], 2);
  add("explicit", [`Name an explicit ${A} song`], [base, { type: "explicit", value: true }], 2);
  add("track1", [`Name a ${A} song that opens its album (track 1)`, `Name a ${A} song that's track 1 on its album`],
    [base, { type: "trackNumber", max: 1 }], 2);

  // keep only prompts the sampled catalog proves are answerable
  return out.filter((c) => matches(c.rules) >= c.min);
}

// one of each kind first, so the questions feel different from each other
function pickDiverse(cands: Candidate[], n: number): Candidate[] {
  const groups = new Map<string, Candidate[]>();
  for (const c of shuffle(cands)) {
    if (!groups.has(c.kind)) groups.set(c.kind, []);
    groups.get(c.kind)!.push(c);
  }
  const lists = shuffle([...groups.values()]);
  const out: Candidate[] = [];
  while (out.length < n && lists.some((l) => l.length)) {
    for (const l of lists) {
      if (out.length >= n) break;
      const c = l.shift();
      if (c) out.push(c);
    }
  }
  return out;
}

const toPrompt = (c: Candidate): Prompt => ({ text: c.text, category: "niche", rules: c.rules });

// used by genre decks: a couple of specific questions about one artist
export async function promptsForArtist(artist: string, n: number): Promise<Prompt[]> {
  const tracks = await sampleTracks(artist, 3);
  return pickDiverse(candidatesFor(artist, tracks), n).map(toPrompt);
}

export function artistOpeners(A: string): string[] {
  return [
    `Name a ${A} song`,
    `Name a ${A} song you'd play first at a party`,
    `Name your favorite ${A} deep cut`,
    `Name a ${A} song everybody knows`,
    `Name an underrated ${A} song`,
    `Name a ${A} song that gets stuck in your head`,
    `Name a ${A} song for a road trip`,
    `Name a ${A} song you can sing every word to`,
  ];
}

// used if Spotify can't be reached: still only about this artist
export function fallbackArtistDeck(artist: string, count: number): Prompt[] {
  const base: Rule = { type: "artists", all: [artist] };
  return shuffle(artistOpeners(artist))
    .slice(0, count)
    .map((text) => ({ text, category: "niche" as const, rules: [base] }));
}

export async function buildArtistDeck(artist: string, count: number): Promise<Prompt[]> {
  const tracks = await sampleTracks(artist, 5);
  const deck = pickDiverse(candidatesFor(artist, tracks), count).map(toPrompt);

  // generic prompts only as a last resort if the catalog was too thin
  const seen = new Set(deck.map((p) => p.text));
  const base: Rule = { type: "artists", all: [artist] };
  for (const text of shuffle(artistOpeners(artist))) {
    if (deck.length >= count) break;
    if (!seen.has(text)) {
      seen.add(text);
      deck.push({ text, category: "niche", rules: [base] });
    }
  }
  return shuffle(deck);
}