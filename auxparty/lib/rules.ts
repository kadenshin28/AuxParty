import type { Rule } from "./prompts";

const norm = (s: string) => s.toLowerCase().trim();

// removes "(feat. X)", "[Remix]" and " - Remastered 2011" so word counts are fair
export const cleanTitle = (t: string) =>
  t.replace(/\(.*?\)|\[.*?\]/g, "").replace(/\s+-\s+.*$/, "").trim();

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

// `track` is the raw Spotify track object
export function checkTrack(track: any, rules: Rule[]): string | null {
  const artists: string[] = (track.artists ?? []).map((a: any) => norm(a.name));
  const rawTitle: string = track.name ?? "";
  const title = norm(rawTitle);
  const year = parseInt((track.album?.release_date ?? "").slice(0, 4), 10);
  const seconds = (track.duration_ms ?? 0) / 1000;

  for (const rule of rules) {
    switch (rule.type) {
      case "artists": {
        const missing = rule.all.filter((a) => !artists.includes(norm(a)));
        if (missing.length) return `That song needs to credit ${rule.all.join(" and ")}.`;
        break;
      }
      case "artistAny": {
        if (!rule.any.some((a) => artists.includes(norm(a)))) {
          return `That song needs to be by ${rule.any.join(" or ")}.`;
        }
        break;
      }
      case "artistCount": {
        if (rule.min !== undefined && artists.length < rule.min) {
          return `That song only credits ${artists.length} artist${artists.length === 1 ? "" : "s"}, it needs at least ${rule.min}.`;
        }
        if (rule.max !== undefined && artists.length > rule.max) {
          return `That song credits ${artists.length} artists, the max is ${rule.max}.`;
        }
        break;
      }
      case "year": {
        if (!(year >= rule.from && year <= rule.to)) {
          return rule.from === rule.to
            ? `That song came out in ${year || "a different year"}, not ${rule.from}.`
            : `That song isn't from ${rule.from}-${rule.to}.`;
        }
        break;
      }
      case "titleWord": {
        const words = title.split(/[^a-z0-9]+/);
        if (!rule.words.some((w) => words.includes(norm(w)))) {
          return `The title needs the word "${rule.words[0]}" in it.`;
        }
        break;
      }
      case "titleWords": {
        const n = cleanTitle(rawTitle).split(/\s+/).filter(Boolean).length;
        if (rule.max !== undefined && n > rule.max) {
          return rule.max === 1 ? "The title has to be one word." : `The title can be at most ${rule.max} words.`;
        }
        if (rule.min !== undefined && n < rule.min) return `The title needs at least ${rule.min} words.`;
        break;
      }
      case "titleRegex": {
        if (!new RegExp(rule.pattern, rule.flags ?? "i").test(rawTitle)) return rule.hint;
        break;
      }
      case "duration": {
        if (rule.minSec !== undefined && seconds < rule.minSec) {
          return `That song is ${fmt(seconds)}, it needs to be longer than ${fmt(rule.minSec)}.`;
        }
        if (rule.maxSec !== undefined && seconds > rule.maxSec) {
          return `That song is ${fmt(seconds)}, it needs to be shorter than ${fmt(rule.maxSec)}.`;
        }
        break;
      }
      case "explicit": {
        if (!!track.explicit !== rule.value) {
          return rule.value
            ? "That needs to be the explicit version."
            : "That needs to be a clean (non-explicit) song.";
        }
        break;
      }
      case "album": {
        if (norm(cleanTitle(track.album?.name ?? "")) !== norm(rule.name)) {
          return `That song needs to be from the album "${rule.name}".`;
        }
        break;
      }
      case "trackNumber": {
        if ((track.track_number ?? 99) > rule.max) {
          return "That song needs to be the first track on its album.";
        }
        break;
      }
    }
  }
  return null;
}