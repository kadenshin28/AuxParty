const cache = new Map<string, number | null>();
const UA = "AuxParty/1.0 (your-email@example.com)"; // MusicBrainz requires a contact in the User-Agent

export async function getPlays(isrc: string | undefined): Promise<number | null> {
  if (!isrc) return null;
  if (cache.has(isrc)) return cache.get(isrc)!;

  let result: number | null = null;
  try {
    // 1) ISRC -> MusicBrainz recording IDs
    const mb = await fetch(
      `https://musicbrainz.org/ws/2/isrc/${encodeURIComponent(isrc)}?fmt=json`,
      { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(3500), cache: "no-store" }
    );
    if (mb.ok) {
      const ids: string[] = ((await mb.json()).recordings ?? []).map((r: any) => r.id).slice(0, 10);

      // 2) recording IDs -> ListenBrainz listen counts
      if (ids.length) {
        const lb = await fetch("https://api.listenbrainz.org/1/popularity/recording", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.LISTENBRAINZ_TOKEN
              ? { Authorization: `Token ${process.env.LISTENBRAINZ_TOKEN}` }
              : {}),
          },
          body: JSON.stringify({ recording_mbids: ids }),
          signal: AbortSignal.timeout(3500),
          cache: "no-store",
        });
        if (lb.ok) {
          const rows = await lb.json();
          const counts = (Array.isArray(rows) ? rows : [])
            .map((r: any) => r.total_listen_count)
            .filter((n: any) => typeof n === "number");
          if (counts.length) result = Math.max(...counts);
        }
      }
    }
  } catch {
    result = null;
  }

  cache.set(isrc, result);
  return result;
}