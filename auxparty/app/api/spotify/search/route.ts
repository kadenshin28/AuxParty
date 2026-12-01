import { NextResponse } from "next/server";
import { appToken } from "@/lib/spotifyApp";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return NextResponse.json([]);

  try {
    const res = await fetch(
      `https://api.spotify.com/v1/search?type=track&limit=6&q=${encodeURIComponent(q)}`,
      { headers: { Authorization: `Bearer ${await appToken()}` }, cache: "no-store" }
    );

    if (!res.ok) {
      console.error("Spotify search failed", res.status, await res.text());
      return NextResponse.json({ error: `Spotify search failed (${res.status})` }, { status: 502 });
    }

    const data = await res.json();
    return NextResponse.json(
      data.tracks.items.map((t: any) => ({
        id: t.id,
        name: t.name,
        artist: t.artists.map((a: any) => a.name).join(", "),
        image: t.album.images?.[2]?.url ?? t.album.images?.[0]?.url ?? null,
        url: t.external_urls.spotify,
      }))
    );
  } catch (e: any) {
    console.error("Search error", e);
    return NextResponse.json({ error: e.message ?? "Search failed" }, { status: 500 });
  }
}