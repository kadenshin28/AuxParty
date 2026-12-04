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
  | { type: "explicit"; value: boolean }
  | { type: "album"; name: string }
  | { type: "trackNumber"; max: number };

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