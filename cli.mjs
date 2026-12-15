#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
const cli = fileURLToPath(import.meta.url);
const [command, arg, ...rest] = process.argv.slice(2);
const help = `Agent Progress
  agent-progress                     Serve MCP over stdio
  agent-progress --http              Serve http://127.0.0.1:8787/mcp
  agent-progress codex               Register with the local Codex CLI
Keep this installation in place after registration.`;
function fail(message) {
  console.error(message);
  process.exit(1);
}
function run(program, args) {
  const result = spawnSync(program, args, { stdio: "inherit" });
  if (result.error?.code === "ENOENT")
    fail(
      "Install the Codex CLI first: https://developers.openai.com/codex/cli/",
    );
  if (result.error) fail(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (command === "--help" || command === "-h") console.log(help);
else if (rest.length || arg !== undefined) fail(help);
else if (command === "codex") {
  const server = existsSync(
    new URL("./plugins/agent-progress/server.mjs", import.meta.url),
  )
    ? fileURLToPath(
        new URL("./plugins/agent-progress/server.mjs", import.meta.url),
      )
    : cli;
  const current = spawnSync("codex", ["mcp", "get", "agent_progress"], {
    stdio: "ignore",
  });
  if (current.status === 0)
    fail(
      "agent_progress is already registered. Inspect it with codex mcp get agent_progress before replacing it.",
    );
  run("codex", [
    "mcp",
    "add",
    "agent_progress",
    "--",
    process.execPath,
    server,
  ]);
  console.log(
    "Restart Codex and check /mcp. Remove with codex mcp remove agent_progress.",
  );
} else if (command === undefined || command === "--http") {
  await import("./dist/server.js");
} else fail(help);
