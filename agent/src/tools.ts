import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { editFile } from "./edit-file.js";
import { confirm } from "./terminal.js";
import path, { dirname } from "node:path";
import { error } from "node:console";

// A tool keeps both of its halves together:
// - definition: what the model sees (sent to the API)
// - execute: what our code runs when the model asks for it
export type Tool = {
  definition: {
    type: "function";
    name: string;
    description: string;
    parameters: Record<string, unknown>;
    strict: boolean;
  };
  execute: (args: any) => string | Promise<string>;
};

export const readFileTool: Tool = {
  definition: {
    type: "function",
    name: "read_file",
    description: "Read a text file and return its contents.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Path of the file to read" },
      },
      required: ["path"],
      additionalProperties: false,
    },
    strict: true,
  },
  execute: (args) => readFileSync(args.path, "utf-8"),
};

export const listFilesTool: Tool = {
  definition: {
    type: "function",
    name: "list_files",
    description:
      'List the files and folders in a directory. Folders end with a slash. Use "." for the current folder.',
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Directory to list" },
      },
      required: ["path"],
      additionalProperties: false,
    },
    strict: true,
  },
  execute: (args) =>
    readdirSync(args.path, { withFileTypes: true })
      .filter((e) => e.name !== "node_modules" && e.name !== ".git")
      .map((e) => (e.isDirectory() ? e.name + "/" : e.name))
      .join("\n"),
};

export const runCommandTool: Tool = {
  definition: {
    type: "function",
    name: "run_command",
    description:
      "Run a shell command in the current folder and return its exit code and output.",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "The shell command to run" },
      },
      required: ["command"],
      additionalProperties: false,
    },
    strict: true,
  },
  execute: async (args) => {
    console.log(`\n The agent wants to run: ${args.command}`);
    if (!(await confirm(" Allow?")))
      return "The user refused to run this command.";
    const r = spawnSync(args.command, {
      shell: true,
      encoding: "utf8",
      timeout: 30_000,
    });
    const output = `${r.stdout ?? ""} ${r.stderr ?? ""}`.slice(0, 10_000);
    return `exit code: ${r.status}\n${output}${r.error ? `\nerror: ${r.error.message}` : ""}`;
  },
};

export const editFileTool: Tool = {
  definition: {
    type: "function",
    name: "edit_file",
    description:
      "Replace one exact piece of text in a file with new text. old_string must match the file exactly, including spaces and line breaks, and must appear exactly once. Read the file first so you can copy the text exactly.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "path of file to read" },
        old_string: {
          type: "string",
          description: "The exact existing text to replace.",
        },
        new_string: {
          type: "string",
          description: "The text to put in its place.",
        },
      },
      required: ["path", "old_string", "new_string"],
      additionalProperties: false,
    },
    strict: true,
  },
  execute: async (args) => {
    console.log(`\n  The agent wants to edit: ${args.path}`);
    console.log("  --- old ---\n" + args.old_string);
    console.log("  --- new ---\n" + args.new_string);
    if (!(await confirm("  Apply this edit?")))
      return "The user refused this edit. The file was not changed.";
    return editFile(args);
  },
};

export const gitDiffTool: Tool = {
  definition: {
    type: "function",
    name: "git_diff",
    description: "Show uncommitted changes to files git already tracks (runs git diff). Read-only.",
    parameters: {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false,
    },
    strict: true,
  },
  execute: () => {
    const r = spawnSync("git", ["diff"], { encoding: "utf8" });
    const output = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim();
    return output.slice(0, 10_000) || "No uncommitted changes.";
  },
};

export const createFileTool: Tool = {
  definition: {
    type: "function",
    name: "create_file",
    description: "create a file at given path with proper extension.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Full path of the new file, including its name and extension, e.g src/utils.js"},
        content: { type: "string", description: "The complete text to write into the file."}
      },
      required: ["path", "content"],
      additionalProperties: false,
    },
    strict: true,
  },
  execute: async (args) => {
    if(existsSync(args.path)){
      throw new Error(`${args.path} already exists. use edit_file to change it, or choose another path.`);
    }

    if(!(await confirm(" Create this file?"))){
      return "The user refused to create this file. Nothing was written.";
    }

    mkdirSync(dirname(args.path), {recursive: true});
    writeFileSync(args.path, args.content, {encoding: "utf8", flag: "wx"});

    const lines = args.content.split("\n").length;
    return `Created ${args.path} (${lines} lines).`;
  }
}
