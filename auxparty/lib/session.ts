import type { NextRequest } from "next/server";

export type Me = {
  id: string;
  name: string;
  avatar: string | null;
  token: string;
};

export async function getMe(req: NextRequest): Promise<Me | null> {
  const token = req.cookies.get("spotify_access_token")?.value;
  if (!token) return null;

  try {
    const res = await fetch("https://api.spotify.com/v1/me", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const me = await res.json();
    if (typeof me.id !== "string") return null;

    return {
      id: me.id,
      name: me.display_name ?? me.id,
      avatar: me.images?.[0]?.url ?? null,
      token,
    };
  } catch {
    return null;
  }
}
