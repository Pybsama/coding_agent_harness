import { rl, confirm } from "./terminal.js";
import { input, runAgent, summarize } from "./agent.js";
import { SUMMARIZE_THRESHOLD } from "./config.js";
import { instructions } from "./prompts.js";
import { tools, run } from "./tools.js";

let controller: AbortController | null = null;

while(true){
  const line = (await rl.question("\n> ")).trim();

  if(!line) continue;
  if(line === "/exit")  break;
  if(line === "/clear") {
    if(await confirm(" Are you sure you want to clear the history? \n")){
      input.length = 0;
    }
    continue;
  }
  if(line === "/compact"){
    await summarize(input);
    continue;
  }

  input.push({role: "user", content: line});
  const result = await runAgent(input, tools, run, instructions);
  console.log("[done] ANSWER: ", result.text);

  // Safe point to compact: the turn is over, every function_call has its output.
  if(result.tokens >= SUMMARIZE_THRESHOLD){
    console.log(`[auto-compact] ${result.tokens} tokens >= ${SUMMARIZE_THRESHOLD}, compacting...`);
    await summarize(input);
  }
}

rl.close();
