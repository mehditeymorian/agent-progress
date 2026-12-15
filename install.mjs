import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const codex = [
  "codex",
  "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex",
  "/Applications/Codex.app/Contents/Resources/codex",
].find((bin) => {
  const result = spawnSync(bin, ["plugin", "add", "--help"], {
    encoding: "utf8",
  });
  return result.status === 0 && result.stdout.includes("PLUGIN@MARKETPLACE");
});
if (!codex) {
  console.error(
    "Update Codex to use plugins, or run node cli.mjs codex for MCP only.",
  );
  process.exit(1);
}
function run(...args) {
  const result = spawnSync(codex, args, { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const existing = spawnSync(codex, ["mcp", "get", "agent_progress"], {
  stdio: "ignore",
});
if (existing.status === 0) {
  console.log(
    "Agent Progress is already configured. To switch from manual registration, run codex mcp remove agent_progress first, then rerun this installer.",
  );
  process.exit(0);
}
run("plugin", "marketplace", "add", root);
run("plugin", "add", "agent-progress@agent-progress-tools");
console.log("Open a new Codex conversation and ask to use Agent Progress.");
