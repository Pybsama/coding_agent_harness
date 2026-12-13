import OpenAI from "openai";
import { config } from "dotenv";

config({ path: "../.env" });

const apiKey = process.env.OPENAI_API_KEY;
const modelName = process.env.OPENAI_MODEL;
const model_context_window = process.env.MODEL_CONTEXT_WINDOW;

if (!apiKey || !modelName) {
  throw new Error("Set OPENAI_API_KEY and OPENAI_MODEL in ../..env");
}

export const model: string = modelName;

export const client = new OpenAI({ apiKey });

export const SUMMARIZE_THRESHOLD = Number(model_context_window) ?? 1000000 * 0.7;
