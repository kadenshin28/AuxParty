# AuxParty
AuxParty is a social music platform that brings friends together through music. Connect your Spotify account, discover what your friends are listening to, share songs, and create a shared music experience.

✨ Features

Spotify Integration: Connect your Spotify account to bring your music experience into AuxParty.

Social Music Feed: Discover what friends are currently listening to.

Friends: Connect with friends through shareable links or one-time codes.

Music Discovery: Explore songs and discover new music through your social network.

Messaging: Communicate with friends directly.

User Profiles: Customize your profile with a display name and profile picture.

Recently Played: Share and revisit your recent music activity.

Reactions: Interact with friends' music activity.

🛠️ Tech Stack

Frontend: Next.js, React, TypeScript, Tailwind CSS

Backend: Next.js API Routes

Authentication & Music: Spotify Web API, Spotify OAuth 2.0

Database: Firebase / Cloud Firestore

🚀 Getting Started

1. Clone the repository

git clone https://github.com/YOUR_USERNAME/auxparty.git
cd auxparty

2. Install dependencies

npm install

3. Configure environment variables

Create a .env.local file in the project root.

Add the credentials required by your Spotify Developer application and Firebase project.

SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=http://127.0.0.1:3000/api/spotify/callback

FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=your_firebase_client_email
FIREBASE_PRIVATE_KEY="your_firebase_private_key"

Make sure the redirect URI matches the one configured in your Spotify Developer Dashboard and the environment variable names match your application code.

4. Run the development server

npm run dev

Open http://127.0.0.1:3000 in your browser.

🔐 Security

Keep API keys and secrets in environment variables.

Never commit .env.local to GitHub.

Keep Spotify access and refresh tokens on the server.

Never expose Firebase Admin credentials to client-side components.

🎯 Project Goal

AuxParty aims to make listening to music more social by connecting friends through their music tastes and listening activity.

Instead of simply listening to music individually, AuxParty creates a space where friends can discover, share, and interact with music together.
