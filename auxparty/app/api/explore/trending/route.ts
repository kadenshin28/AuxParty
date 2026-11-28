// app/api/explore/trending/route.ts
import { NextResponse } from "next/server";
import { getJson, mapTrack, type Track } from "@/lib/deezer";

export async function GET() {
  const chart = await getJson<{ data?: any[] }>(
    "https://api.deezer.com/chart/0/tracks?limit=25"
  );

  if (!chart?.data) {
    return NextResponse.json({ tracks: [] }, { status: 502 });
  }

  return NextResponse.json({ tracks: chart.data.map(mapTrack) });
}
