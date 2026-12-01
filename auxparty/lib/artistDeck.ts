import type { Prompt, Rule } from "./prompts";
import { searchTracksRaw } from "./spotifyApp";
import { checkTrack } from "./rules";

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

type Candidate = { text: string; rules: Rule[]; min: number };

export async function buildArtistDeck(artist: string, count: number): Promise<Prompt[]> {
  // sample the artist's catalog (5 pages of 10 results)
  const pages = await Promise.all(
    [0, 10, 20, 30, 40].map((o) => searchTracksRaw(`artist:"${artist}"`, o))
  );
  const byId = new Map<string, any>();
  for (const t of pages.flat()) {
    const credited = (t.artists ?? []).some((a: any) => a.name.toLowerCase() === artist.toLowerCase());
    if (credited) byId.set(t.id, t);
  }
  const tracks = [...byId.values()];

  const A = artist;
  const base: Rule = { type: "artists", all: [A] };
  const matches = (rules: Rule[]) => tracks.filter((t) => checkTrack(t, rules) === null).length;
  const candidates: Candidate[] = [];

  // collaborators who actually appear on this artist's songs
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
      candidates.push({
        text: `Name a ${A} song featuring ${name}`,
        rules: [{ type: "artists", all: [A, name] }],
        min: 1,
      })
    );

  candidates.push(
    { text: `Name a ${A} song with a one-word title`, rules: [base, { type: "titleWords", max: 1 }], min: 2 },
    { text: `Name a ${A} song longer than 5 minutes`, rules: [base, { type: "duration", minSec: 300 }], min: 1 },
    { text: `Name a ${A} song shorter than 3 minutes`, rules: [base, { type: "duration", maxSec: 180 }], min: 2 },
    { text: `Name a ${A} song with 3 or more credited artists`, rules: [base, { type: "artistCount", min: 3 }], min: 1 },
    { text: `Name a clean (non-explicit) ${A} song`, rules: [base, { type: "explicit", value: false }], min: 2 },
    { text: `Name an explicit ${A} song`, rules: [base, { type: "explicit", value: true }], min: 2 }
  );

  // decades
  const decades = new Set<number>();
  for (const t of tracks) {
    const y = parseInt((t.album?.release_date ?? "").slice(0, 4), 10);
    if (y) decades.add(Math.floor(y / 10) * 10);
  }
  decades.forEach((d) =>
    candidates.push({
      text: `Name a ${A} song from the ${d}s`,
      rules: [base, { type: "year", from: d, to: d + 9 }],
      min: 3,
    })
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
      candidates.push({
        text: `Name a ${A} song that starts with the letter ${l.toUpperCase()}`,
        rules: [base, { type: "titleRegex", pattern: `^${l}`, hint: `The title has to start with ${l.toUpperCase()}.` }],
        min: 3,
      })
    );

  // keep only prompts that the sampled catalog proves are answerable
  const valid = shuffle(candidates.filter((c) => matches(c.rules) >= c.min));

  const openers = shuffle([
    `Name a ${A} song`,
    `Name a ${A} song you'd play first at a party`,
    `Name your favorite ${A} deep cut`,
    `Name a ${A} song everybody knows`,
  ]);

  const picked: string[] = [];
  const deck: Prompt[] = [];
  const add = (text: string, rules: Rule[]) => {
    if (picked.includes(text)) return;
    picked.push(text);
    deck.push({ text, category: "niche", rules });
  };

  valid.slice(0, Math.max(count - 2, 0)).forEach((c) => add(c.text, c.rules));
  openers.forEach((t) => deck.length < count && add(t, [base]));
  let i = 2;
  while (deck.length < count) add(`Name a ${A} song (round ${i++})`, [base]);

  return shuffle(deck);
}