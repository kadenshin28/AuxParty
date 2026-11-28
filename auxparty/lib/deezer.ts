// lib/deezer.ts
export type Track = {
  id: string;
  title: string;
  artist: string;
  cover: string;
  preview: string | null; // 30s mp3 preview, when Deezer provides one
};

type DeezerTrack = {
  id: number;
  title: string;
  preview?: string;
  artist?: { name?: string };
  album?: { cover_medium?: string };
};

export function mapTrack(t: DeezerTrack): Track {
  return {
    id: String(t.id),
    title: t.title,
    artist: t.artist?.name ?? "",
    cover: t.album?.cover_medium ?? "",
    preview: t.preview || null,
  };
}

export async function getJson<T = any>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 600 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}