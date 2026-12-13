import * as readline from "node:readline/promises";

export const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

export async function confirm(question: string): Promise<boolean> {
  const answer = await rl.question(`${question} [y/N] `);
  return answer.trim().toLowerCase() === "y";
}
