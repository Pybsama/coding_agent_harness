import OpenAI from "openai";
import { config } from "dotenv";

config({ path: "../.env" });

const apiKey = process.env.OPENAI_API_KEY;
const modelName = process.env.OPENAI_MODEL;

if (!apiKey || !modelName) {
  throw new Error("Set OPENAI_API_KEY and OPENAI_MODEL in ../..env");
}

export const model: string = modelName;

export const client = new OpenAI({ apiKey });


const COMPACT_RATIO = 0.7;

const DEFAULT_CONTEXT_WINDOW = 1_000_000;


let contextWindow = Number(process.env.MODEL_CONTEXT_WINDOW);
if (Number.isNaN(contextWindow) || contextWindow <= 0) {
  contextWindow = DEFAULT_CONTEXT_WINDOW;
}

export const SUMMARIZE_THRESHOLD = Math.floor(contextWindow * COMPACT_RATIO);

console.log(`[config] compacting at ${SUMMARIZE_THRESHOLD} tokens`);
