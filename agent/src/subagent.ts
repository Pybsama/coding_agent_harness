import {
  readFileTool,
  listFilesTool,
  editFileTool,
  runCommandTool,
  gitDiffTool,
  type Tool,
} from "./tools.js";
import { solver_prompt, tester_prompt, reviewer_prompt } from "./prompts.js";
import { runAgent } from "./agent.js";

// Each worker: the tools it may use, and its system prompt.
// No worker gets delegateTaskTool, so a worker can never start another worker.
const roles: Record<string, { tools: Tool[]; instructions: string }> = {
  solver: { tools: [readFileTool, listFilesTool, editFileTool], instructions: solver_prompt },
  tester: { tools: [readFileTool, listFilesTool, runCommandTool], instructions: tester_prompt },
  reviewer: { tools: [readFileTool, listFilesTool, gitDiffTool], instructions: reviewer_prompt },
};

// The main agent's tool for handing work to a worker.
export const delegateTaskTool: Tool = {
  definition: {
    type: "function", 
    name: "delegate_task",
    description: `Give a task to a worker agent and get back its report.
Workers:
- solver: reads and edits files. Cannot run commands.
- tester: runs test commands. Cannot edit files.
- reviewer: reads files and sees uncommitted changes (git diff). Cannot edit or run commands.
A worker starts with an empty memory. It cannot see this conversation or other workers' reports,
so put everything it needs in the task.`,
    parameters: {
      type: "object",
      properties: {
        role: { type: "string", enum: ["solver", "tester", "reviewer"] },
        task: { type: "string", description: "A complete instruction for the worker." },
      },
      required: ["role", "task"],
      additionalProperties: false,
    },
    strict: true,
  },

  execute: async (args) => {
    // hasOwn instead of roles[args.role]: every object also has inherited keys like "constructor".
    if (!Object.hasOwn(roles, args.role)) {
      throw new Error(`Unknown role: ${args.role}`);
    }
    const role = roles[args.role];

    console.log(`\n[${args.role}] task: ${args.task}`);

    // A brand new history: the worker sees only its task.
    const history: any[] = [{ role: "user", content: args.task }];
    const result = await runAgent(history, role.tools, role.instructions, args.role);

    // Only the report goes back to the main agent. Cap it so it can't flood the main history.
    return result.text.slice(0, 4_000);
  },
};
