let cached: { token: string; exp: number } | null = null;

export async function appToken() {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const basic = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  const d = await res.json();
  cached = { token: d.access_token, exp: Date.now() + d.expires_in * 1000 };
  return cached.token;
}

export async function getTrack(id: string) {
  if (!id) return null;
  const res = await fetch(`https://api.spotify.com/v1/tracks/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${await appToken()}` },
    cache: "no-store",
  });
  return res.ok ? res.json() : null;
}

export async function resolveArtist(name: string): Promise<{ id: string; name: string } | null> {
  const res = await fetch(
    `https://api.spotify.com/v1/search?type=artist&limit=1&q=${encodeURIComponent(name)}`,
    { headers: { Authorization: `Bearer ${await appToken()}` }, cache: "no-store" }
  );
  if (!res.ok) return null;
  const a = (await res.json()).artists?.items?.[0];
  return a ? { id: a.id, name: a.name } : null; // name = Spotify's exact spelling
}

export async function searchTracksRaw(q: string, offset = 0): Promise<any[]> {
  const res = await fetch(
    `https://api.spotify.com/v1/search?type=track&limit=10&offset=${offset}&q=${encodeURIComponent(q)}`,
    { headers: { Authorization: `Bearer ${await appToken()}` }, cache: "no-store" }
  );
  return res.ok ? (await res.json()).tracks?.items ?? [] : [];
}