import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { grokFiles, grokPlugin } from "./plugin-files.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const [target = "codex", ...extra] = process.argv.slice(2);
if (extra.length || !["codex", "grok"].includes(target)) {
  console.error("Usage: node install.mjs [codex|grok]");
  process.exit(1);
}
if (target === "grok") installGrok();
else installCodex();

function installGrok() {
  const local = join(homedir(), ".cursor", "plugins", "local");
  const dest = join(local, "agent-progress");
  if (existsSync(dest)) {
    console.error(
      "Existing plugin left unchanged. Move it outside the local plugins folder before reinstalling: " +
        dest,
    );
    process.exit(1);
  }
  mkdirSync(local, { recursive: true });
  // Stage outside the watched directory. Never link back into the checkout.
  const temp = mkdtempSync(join(dirname(local), ".agent-progress-"));
  try {
    for (const file of grokFiles) {
      const out = join(temp, file);
      mkdirSync(dirname(out), { recursive: true });
      copyFileSync(join(root, grokPlugin, file), out);
    }
    // GUI apps may not inherit the shell's Node version manager or PATH.
    const configPath = join(temp, "mcp.json");
    const config = JSON.parse(readFileSync(configPath, "utf8"));
    config.mcpServers.agent_progress.command = process.execPath;
    writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
    renameSync(temp, dest);
  } catch (error) {
    rmSync(temp, { recursive: true, force: true });
    throw error;
  }
  console.log(
    "Installed Agent Progress in " +
      dest +
      "\nIn Grok Build, run Developer: Reload Window and start a new chat.",
  );
}

function installCodex() {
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
    console.error("Update Codex to a version with plugin support.");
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
}
