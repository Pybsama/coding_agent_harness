import { client, model } from "./config.js";
import { summarization_prompt } from "./prompts.js";
import type { RunTable } from "./tools.js";

// The main conversation history. Exported so mini.ts can clear and compact it.
export const input: any[] = [];

// What one run of the loop gives back to its caller.
export type AgentResult = {
  text: string;   // the final answer
  tokens: number; // rough size of `history` after the answer (last call's input + output)
};

const MAX_STEPS = 10;

// Runs the agent loop on ANY history, with ANY tools. It touches no globals,
// so a subagent can call it with its own fresh history.
export async function runAgent(
  history: any[],
  tools: any[],
  run: RunTable,
  instructions: string,
  label = "main",
): Promise<AgentResult> {
  let tokens = 0;

  for (let step = 1; step <= MAX_STEPS; step++) {
    console.log(`\n[${label} call ${step}] sending ${history.length} items to the model`);
    const response = await client.responses.create({
      model,
      tools,
      input: history,
      instructions,
    });

    const inputTokens = response.usage?.input_tokens ?? 0;
    const outputTokens = response.usage?.output_tokens ?? 0;
    tokens = inputTokens + outputTokens;
    console.log(`[${label} call ${step}] tokens: ${inputTokens} in, ${outputTokens} out`);

    history.push(...response.output);

    const calls: any[] = [];
    for (const item of response.output) {
      if (item.type === "function_call") calls.push(item);
    }

    // No tool calls means the model gave its final answer.
    if (calls.length === 0) {
      return { text: response.output_text, tokens };
    }

    for (const call of calls) {
      console.log(`[${label} call ${step}] model asks for: ${call.name} (${call.arguments})`);
      let result: string;
      try {
        if (!run[call.name]) throw new Error(`Unknown tool ${call.name}`);
        result = await run[call.name](JSON.parse(call.arguments));
      } catch (err) {
        result = `Error: ${(err as Error).message}`;
      }

      console.log(`[${label} call ${step}] tool returned ${result.length} characters`);
      history.push({
        type: "function_call_output",
        call_id: call.call_id,
        output: result,
      });
    }
  }

  // The loop ran out of steps. Every function_call has its output at this point,
  // so the history is still valid; the caller just gets told the work is unfinished.
  return {
    text: `Stopped after ${MAX_STEPS} steps without a final answer. The task may be unfinished.`,
    tokens,
  };
}

export async function summarize(input: any[]) {
  const response = await client.responses.create({
    model,
    input,
    instructions: summarization_prompt
  })

  input.length = 0;
  input.push({role: "user", content: response.output_text});
  console.log(`Resetted context window : `, response.usage?.input_tokens);
}
