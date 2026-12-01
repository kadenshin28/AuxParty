export type Rule =
  | { type: "artists"; all: string[] }      // song must credit ALL of these artists
  | { type: "artistAny"; any: string[] }    // song must credit at least ONE
  | { type: "year"; from: number; to: number }
  | { type: "titleWord"; words: string[] }; // title must contain one of these words

export type Prompt = { text: string; rules?: Rule[] };

export const prompts: Prompt[] = [
  // specific
  { text: "Name a Drake song featuring Nicki Minaj", rules: [{ type: "artists", all: ["Drake", "Nicki Minaj"] }] },
  { text: "Name a Taylor Swift song", rules: [{ type: "artists", all: ["Taylor Swift"] }] },
  { text: "Name a song from 2015", rules: [{ type: "year", from: 2015, to: 2015 }] },
  {
    text: "Name a song with a color in the title",
    rules: [{ type: "titleWord", words: ["red", "blue", "green", "yellow", "black", "white", "pink", "purple", "gold", "orange"] }],
  },
  // open ended (no validation)
  { text: "Name a song that makes you cry" },
  { text: "Name a song you'd play at a road trip's first mile" },
  { text: "Name a song everyone knows the words to" },
  { text: "Name a song you're embarrassed to love" },
];