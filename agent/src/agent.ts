import { client, model } from "./config.js";
import { summarization_prompt } from "./prompts.js";
import type { Tool } from "./tools.js";

export const input: any[] = [];

export type AgentResult = {
  text: string;   
  tokens: number; 
};

const DEFAULT_MAX_STEPS = 10;

export async function runAgent(
  history: any[],
  tools: Tool[],
  instructions: string,
  label = "main",
  maxSteps = DEFAULT_MAX_STEPS,
): Promise<AgentResult> {
  let tokens = 0;
  // The API only gets the definitions. The execute functions stay in our code.
  const definitions = tools.map((t) => t.definition);

  for (let step = 1; step <= maxSteps; step++) {
    console.log(`\n[${label} call ${step}] sending ${history.length} items to the model`);
    const response = await client.responses.create({
      model,
      tools: definitions,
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

    if (calls.length === 0) {
      return { text: response.output_text, tokens };
    }

    for (const call of calls) {
      console.log(`[${label} call ${step}] model asks for: ${call.name} (${call.arguments})`);
      let result: string;
      try {
        // Find the tool the model asked for, in THIS agent's list only.
        const tool = tools.find((t) => t.definition.name === call.name);
        if (!tool) throw new Error(`Unknown tool ${call.name}`);
        result = await tool.execute(JSON.parse(call.arguments));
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

  return {
    text: `Stopped after ${maxSteps} steps without a final answer. The task may be unfinished.`,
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
