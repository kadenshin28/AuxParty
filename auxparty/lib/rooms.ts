import { prompts, type Prompt } from "./prompts";

export const TOTAL_ROUNDS = 5;

export function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export function pickPrompt(used: string[]): Prompt {
  const left = prompts.filter((p) => !used.includes(p.text));
  const pool = left.length ? left : prompts;
  return pool[Math.floor(Math.random() * pool.length)];
}