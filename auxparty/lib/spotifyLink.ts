export function spotifySearchUrl(song: string, artist: string) {
  return `https://open.spotify.com/search/${encodeURIComponent(`${song} ${artist}`)}`;
}