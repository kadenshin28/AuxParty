import { NextResponse } from "next/server";
import { appToken } from "@/lib/spotifyApp";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim();
  const genre = sp.get("genre")?.trim();
  const query = q ? q : genre ? `genre:"${genre}"` : "";
  if (!query) return NextResponse.json([]);

  try {
    const res = await fetch(
      `https://api.spotify.com/v1/search?type=artist&limit=8&q=${encodeURIComponent(query)}`,
      { headers: { Authorization: `Bearer ${await appToken()}` }, cache: "no-store" }
    );
    if (!res.ok) {
      console.error("Artist search failed", res.status, await res.text());
      return NextResponse.json({ error: `Spotify search failed (${res.status})` }, { status: 502 });
    }
    const items: any[] = (await res.json()).artists?.items ?? [];
    return NextResponse.json(
      items.map((a) => ({
        id: a.id,
        name: a.name,
        image: a.images?.[2]?.url ?? a.images?.[0]?.url ?? null,
        genres: (a.genres ?? []).slice(0, 2),
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Search failed" }, { status: 500 });
  }
}