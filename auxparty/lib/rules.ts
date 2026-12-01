import type { Rule } from "./prompts";

const norm = (s: string) => s.toLowerCase().trim();

// `track` is the raw Spotify track object
export function checkTrack(track: any, rules: Rule[]): string | null {
  const artists: string[] = (track.artists ?? []).map((a: any) => norm(a.name));
  const title = norm(track.name ?? "");
  const year = parseInt((track.album?.release_date ?? "").slice(0, 4), 10);

  for (const rule of rules) {
    if (rule.type === "artists") {
      const missing = rule.all.filter((a) => !artists.includes(norm(a)));
      if (missing.length) return `That song needs to credit ${rule.all.join(" and ")}.`;
    }
    if (rule.type === "artistAny") {
      if (!rule.any.some((a) => artists.includes(norm(a)))) {
        return `That song needs to be by ${rule.any.join(" or ")}.`;
      }
    }
    if (rule.type === "year") {
      if (!(year >= rule.from && year <= rule.to)) {
        return rule.from === rule.to
          ? `That song came out in ${year || "a different year"}, not ${rule.from}.`
          : `That song isn't from ${rule.from}-${rule.to}.`;
      }
    }
    if (rule.type === "titleWord") {
      const words = title.split(/[^a-z0-9]+/);
      if (!rule.words.some((w) => words.includes(norm(w)))) {
        return "The title doesn't have a word that fits this prompt.";
      }
    }
  }
  return null;
}