# AuxParty

AuxParty is a multiplayer music trivia game for groups that also tracks your Spotify listening stats. One person hosts a room, everyone else joins with a 4-letter code or a shareable link, and each round asks a question like "Name a Drake song featuring Nicki Minaj" or "Name a song with a one-word title." You search for a song, lock it in before the 25-second timer runs out, and the rarer your pick, the more points you earn.

## Features
- Host or join rooms with a code or a /join/CODE link
- 7 rounds per game with a countdown timer and a live leaderboard
- Rarity scoring: a pick nobody else chose scores 100, shared picks score less
- Prompt categories: Hip Hop, Pop, R&B, Rock, Country, Throwbacks, and Niche
- Artist mode: type any artist and the game builds prompts from their real catalog
- Server-side answer checking against Spotify data (artists, release year, song length, explicit or clean, title rules)
- Spotify stats: connect your account to see your listening stats and recently played tracks on your profile
- Listening stats include: Recently played, top artist, how long you listened for, trending songs, and recommended songs.
- No Spotify login needed to join and play a game


## Tech stack
Next.js (App Router), TypeScript, Tailwind CSS, Firebase Firestore (via firebase-admin), Spotify Web API
