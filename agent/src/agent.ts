import { client, model, SUMMARIZE_THRESHOLD } from "./config.js";
import { instructions, summarization_prompt } from "./prompts.js";
import { tools, run } from "./tools.js";

// The conversation history. Exported so mini.ts can clear it.
export const input: any[] = [];

let CURR_CONTEXT_WINDOW_SIZE = 0 ;

export async function runAgent(userText: string) {
  input.push({role:"user", content: userText});

  for (let step = 1; step <= 10; step++) {
  
    console.log(`\n[call ${step}] sending ${input.length} items to the model`);
    const response = await client.responses.create({
      model,
      tools,
      input,
      instructions,
    });

    CURR_CONTEXT_WINDOW_SIZE = response.usage?.input_tokens ?? 0;

    console.log("Current context window : ", CURR_CONTEXT_WINDOW_SIZE);

    input.push(...response.output);

    const calls: any[] = [];

    for (const item of response.output) {
      if (item.type === "function_call") calls.push(item);
    }

    if (calls.length === 0) {
      console.log("[done] ANSWER: ", response.output_text);
      if(CURR_CONTEXT_WINDOW_SIZE >= SUMMARIZE_THRESHOLD){
        await summarize(input);
      }
      break;
    }

    for (const call of calls) {
      console.log(
        `[call ${step}] model asks for: ${call.name} (${call.arguments})`,
      );
      let result: string;
      try {
        if (!run[call.name]) throw new Error(`unknown tool ${call.name}`);
        result = await run[call.name](JSON.parse(call.arguments));
      } catch (err) {
        result = `Error: ${(err as Error).message}`;
      }

      console.log(`[call ${step}] tool returned ${result.length} characters`);
      input.push({
        type: "function_call_output",
        call_id: call.call_id,
        output: result,
      });
    }
  }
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
