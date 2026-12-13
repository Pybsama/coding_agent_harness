import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { editFile } from "./edit-file.js";
import { confirm } from "./terminal.js";

export const tools = [
  {
    type: "function" as const,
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
  {
    type: "function" as const,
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
  {
    type: "function" as const,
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
  {
    type: "function" as const,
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
];

export type RunTable = Record<string, (args: any) => string | Promise<string>>;

export const run: RunTable = {
  read_file: (args) => readFileSync(args.path, "utf-8"),

  list_files: (args) =>
    readdirSync(args.path, { withFileTypes: true })
      .filter((e) => e.name !== "node_modules" && e.name !== ".git")
      .map((e) => (e.isDirectory() ? e.name + "/" : e.name))
      .join("\n"),

  run_command: async (args) => {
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

  edit_file: async (args) => {
    console.log(`\n  The agent wants to edit: ${args.path}`);
    console.log("  --- old ---\n" + args.old_string);
    console.log("  --- new ---\n" + args.new_string);
    if (!(await confirm("  Apply this edit?")))
      return "The user refused this edit. The file was not changed.";
    return editFile(args);
  },
};
