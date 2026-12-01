export const categories = [
  { id: "mixed", label: "Mixed", emoji: "🎲" },
  { id: "hiphop", label: "Hip Hop", emoji: "🎤" },
  { id: "pop", label: "Pop", emoji: "✨" },
  { id: "rnb", label: "R&B", emoji: "💜" },
  { id: "rock", label: "Rock", emoji: "🎸" },
  { id: "country", label: "Country", emoji: "🤠" },
  { id: "throwback", label: "Throwbacks", emoji: "📼" },
  { id: "niche", label: "Niche", emoji: "🔬" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];