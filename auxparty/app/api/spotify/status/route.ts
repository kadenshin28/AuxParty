import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const connected = Boolean(req.cookies.get("spotify_access_token")?.value);
  return NextResponse.json({ connected });
}