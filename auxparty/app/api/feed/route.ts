import { NextResponse, connection } from "next/server";
import { friends } from "../../../lib/friends";

const songs = [
  { song: "Blinding Lights", artist: "The Weeknd" },
  { song: "Redbone", artist: "Childish Gambino" },
  { song: "Latch", artist: "Disclosure" },
  { song: "Electric Feel", artist: "MGMT" },
  { song: "Good Days", artist: "SZA" },
];

export async function GET() {
  await connection();

  const live = friends.map((f) => {
    const pick = songs[Math.floor(Math.random() * songs.length)];
    return { name: f.name, song: pick.song, artist: pick.artist };
  });

  return NextResponse.json(live);
}