import type { CategoryId } from "./categories";

export type Rule =
  | { type: "artists"; all: string[] }
  | { type: "artistAny"; any: string[] }
  | { type: "artistCount"; min?: number; max?: number }
  | { type: "year"; from: number; to: number }
  | { type: "titleWord"; words: string[] }
  | { type: "titleWords"; min?: number; max?: number }
  | { type: "titleRegex"; pattern: string; hint: string; flags?: string }
  | { type: "duration"; minSec?: number; maxSec?: number }
  | { type: "explicit"; value: boolean };

export type Prompt = {
  text: string;
  category: Exclude<CategoryId, "mixed">;
  rules?: Rule[];
};

const by = (...all: string[]): Rule[] => [{ type: "artists", all }];
const years = (from: number, to: number): Rule[] => [{ type: "year", from, to }];
const oneWord: Rule = { type: "titleWords", max: 1 };
const longer = (minSec: number): Rule => ({ type: "duration", minSec });
const shorter = (maxSec: number): Rule => ({ type: "duration", maxSec });

export const prompts: Prompt[] = [
  // ---------- HIP HOP ----------
  { category: "hiphop", text: "Name a Drake song", rules: by("Drake") },
  { category: "hiphop", text: "Name a Drake song featuring Nicki Minaj", rules: by("Drake", "Nicki Minaj") },
  { category: "hiphop", text: "Name a Kendrick Lamar song", rules: by("Kendrick Lamar") },
  { category: "hiphop", text: "Name a song by Kendrick Lamar and SZA", rules: by("Kendrick Lamar", "SZA") },
  { category: "hiphop", text: "Name a Travis Scott song", rules: by("Travis Scott") },
  { category: "hiphop", text: "Name a song by Travis Scott and Drake", rules: by("Travis Scott", "Drake") },
  { category: "hiphop", text: "Name a Cardi B song", rules: by("Cardi B") },
  { category: "hiphop", text: "Name a song by Future and Metro Boomin", rules: by("Future", "Metro Boomin") },
  { category: "hiphop", text: "Name a Kanye West song", rules: by("Kanye West") },
  { category: "hiphop", text: "Name a rap song you know every word to" },
  { category: "hiphop", text: "Name a rap song that gets you hyped" },
  { category: "hiphop", text: "Name a Drake song with a one-word title", rules: [...by("Drake"), oneWord] },
  { category: "hiphop", text: "Name a Drake song from before 2012", rules: [...by("Drake"), ...years(2006, 2011)] },
  { category: "hiphop", text: "Name a clean (non-explicit) Drake song", rules: [...by("Drake"), { type: "explicit", value: false }] },
  { category: "hiphop", text: "Name a Kendrick Lamar song with a one-word title", rules: [...by("Kendrick Lamar"), oneWord] },
  { category: "hiphop", text: "Name a Travis Scott song longer than 5 minutes", rules: [...by("Travis Scott"), longer(300)] },

  // ---------- POP ----------
  { category: "pop", text: "Name a Taylor Swift song", rules: by("Taylor Swift") },
  { category: "pop", text: "Name a song by Ariana Grande and Nicki Minaj", rules: by("Ariana Grande", "Nicki Minaj") },
  { category: "pop", text: "Name a Dua Lipa song", rules: by("Dua Lipa") },
  { category: "pop", text: "Name a Harry Styles song", rules: by("Harry Styles") },
  { category: "pop", text: "Name an Olivia Rodrigo song", rules: by("Olivia Rodrigo") },
  { category: "pop", text: "Name a pop song from the 2010s", rules: years(2010, 2019) },
  { category: "pop", text: "Name a pop song from the 2020s", rules: years(2020, 2029) },
  { category: "pop", text: "Name a pop song you can't help singing along to" },
  { category: "pop", text: "Name a Taylor Swift song with a one-word title", rules: [...by("Taylor Swift"), oneWord] },
  { category: "pop", text: "Name a Taylor Swift song longer than 5 minutes", rules: [...by("Taylor Swift"), longer(300)] },
  { category: "pop", text: "Name a Taylor Swift song under 3 minutes", rules: [...by("Taylor Swift"), shorter(180)] },

  // ---------- R&B ----------
  { category: "rnb", text: "Name a SZA song", rules: by("SZA") },
  { category: "rnb", text: "Name a song by The Weeknd", rules: by("The Weeknd") },
  { category: "rnb", text: "Name a song by Rihanna and Drake", rules: by("Rihanna", "Drake") },
  { category: "rnb", text: "Name a Beyoncé song", rules: by("Beyoncé") },
  { category: "rnb", text: "Name an Usher song", rules: by("Usher") },
  { category: "rnb", text: "Name an R&B song from the 2000s", rules: years(2000, 2009) },
  { category: "rnb", text: "Name the perfect late night slow jam" },
  { category: "rnb", text: "Name a SZA song with a one-word title", rules: [...by("SZA"), oneWord] },
  { category: "rnb", text: "Name an Usher song with a one-word title", rules: [...by("Usher"), oneWord] },

  // ---------- ROCK ----------
  { category: "rock", text: "Name a Queen song", rules: by("Queen") },
  { category: "rock", text: "Name a Foo Fighters song", rules: by("Foo Fighters") },
  { category: "rock", text: "Name a Fleetwood Mac song", rules: by("Fleetwood Mac") },
  { category: "rock", text: "Name a rock song from the 1990s", rules: years(1990, 1999) },
  { category: "rock", text: "Name a song you'd air guitar to" },
  { category: "rock", text: "Name a rock song everyone sings at karaoke" },
  { category: "rock", text: "Name a Queen song longer than 6 minutes", rules: [...by("Queen"), longer(360)] },
  { category: "rock", text: "Name a Foo Fighters song with a one-word title", rules: [...by("Foo Fighters"), oneWord] },

  // ---------- COUNTRY ----------
  { category: "country", text: "Name a Morgan Wallen song", rules: by("Morgan Wallen") },
  { category: "country", text: "Name a Luke Combs song", rules: by("Luke Combs") },
  { category: "country", text: "Name a Dolly Parton song", rules: by("Dolly Parton") },
  { category: "country", text: "Name a song by Kenny Rogers and Dolly Parton", rules: by("Kenny Rogers", "Dolly Parton") },
  { category: "country", text: "Name a country song from the 2010s", rules: years(2010, 2019) },
  { category: "country", text: "Name a country song that tells a story" },
  { category: "country", text: "Name a Luke Combs song with a one-word title", rules: [...by("Luke Combs"), oneWord] },

  // ---------- THROWBACKS ----------
  { category: "throwback", text: "Name a song from the 1980s", rules: years(1980, 1989) },
  { category: "throwback", text: "Name a song from the 1990s", rules: years(1990, 1999) },
  { category: "throwback", text: "Name a song from the 2000s", rules: years(2000, 2009) },
  { category: "throwback", text: "Name a song from 2015", rules: years(2015, 2015) },
  { category: "throwback", text: "Name a song from your middle school years" },
  { category: "throwback", text: "Name a song that instantly takes you back" },

  // ---------- NICHE ----------
  {
    category: "niche",
    text: "Name a song with a number in the title",
    rules: [{
      type: "titleRegex",
      pattern: "\\b(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|hundred|thousand|million)\\b",
      hint: "The title needs a number in it.",
    }],
  },
  {
    category: "niche",
    text: "Name a one-word song that's also a color",
    rules: [oneWord, { type: "titleWord", words: ["red", "blue", "green", "yellow", "black", "white", "pink", "purple", "gold", "orange", "silver"] }],
  },
  {
    category: "niche",
    text: "Name a song with a question mark in the title",
    rules: [{ type: "titleRegex", pattern: "\\?", hint: "The title needs a question mark." }],
  },
  {
    category: "niche",
    text: "Name a song whose title starts with the letter Z",
    rules: [{ type: "titleRegex", pattern: "^z", hint: "The title has to start with Z." }],
  },
  {
    category: "niche",
    text: "Name a song with a title that's ALL CAPS",
    rules: [{ type: "titleRegex", pattern: "^[^a-z]*[A-Z][^a-z]*$", flags: "", hint: "The title has to be ALL CAPS, like HUMBLE." }],
  },
  { category: "niche", text: "Name a song longer than 7 minutes", rules: [longer(420)] },
  { category: "niche", text: "Name a song shorter than 90 seconds", rules: [shorter(90)] },
  { category: "niche", text: "Name a song with at least 4 credited artists", rules: [{ type: "artistCount", min: 4 }] },
  { category: "niche", text: "Name a song with exactly 3 credited artists", rules: [{ type: "artistCount", min: 3, max: 3 }] },
  { category: "niche", text: "Name a one-word song from 1999", rules: [oneWord, ...years(1999, 1999)] },
];