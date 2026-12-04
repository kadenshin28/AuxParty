import type { Prompt } from "./prompts";
import { appToken, searchTracksRaw } from "./spotifyApp";
import { promptsForArtist, shuffle } from "./artistDeck";

const GENRES: Record<string, string> = {
  hiphop: "hip hop",
  pop: "pop",
  rnb: "r&b",
  rock: "rock",
  country: "country",
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

// random artists in a genre (a random page, so it's different every game)
async function artistsInGenre(genre: string): Promise<string[]> {
  const offset = pick([0, 10, 20, 30]);
  const res = await fetch(
    `https://api.spotify.com/v1/search?type=artist&limit=10&offset=${offset}&q=${encodeURIComponent(`genre:"${genre}"`)}`,
    { headers: { Authorization: `Bearer ${await appToken()}` }, cache: "no-store" }
  );
  if (!res.ok) return [];
  return ((await res.json()).artists?.items ?? []).map((a: any) => a.name);
}

// throwbacks: artists with songs from a random decade
async function artistsFromDecade(): Promise<string[]> {
  const decade = pick([1980, 1990, 2000, 2010]);
  const items = await searchTracksRaw(`year:${decade}-${decade + 9}`, pick([0, 10, 20, 30, 40]));
  return [...new Set(items.map((t: any) => t.artists?.[0]?.name).filter(Boolean))] as string[];
}

export async function buildGenreDeck(category: string, count: number): Promise<Prompt[]> {
  let pool: string[] = [];
  if (category === "throwback") {
    pool = await artistsFromDecade();
  } else {
    const genres = GENRES[category]
      ? [GENRES[category]]
      : shuffle(Object.values(GENRES)).slice(0, 3); // mixed: 3 random genres
    pool = (await Promise.all(genres.map(artistsInGenre))).flat();
  }

  const artists = shuffle([...new Set(pool)]).slice(0, 6);
  const perArtist = await Promise.all(
    artists.map((a) => promptsForArtist(a, 2).catch(() => [] as Prompt[]))
  );

  // round robin: the first questions all hit different artists
  const deck: Prompt[] = [];
  for (let i = 0; i < 2; i++) {
    for (const list of shuffle(perArtist)) {
      if (list[i] && deck.length < count) deck.push(list[i]);
    }
  }
  return deck;
}