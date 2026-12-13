import { rl, confirm } from "./terminal.js";
import { input, runAgent, summarize } from "./agent.js";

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
  
  await runAgent(line);
}

rl.close();
