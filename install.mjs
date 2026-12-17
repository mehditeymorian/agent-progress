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
import { filesFor, packages } from "./plugin-files.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const [target = "codex", ...extra] = process.argv.slice(2);
if (extra.length || !Object.hasOwn(packages, target)) {
  console.error("Usage: node install.mjs [codex|grok|antigravity|vscode]");
  process.exit(1);
}
if (target === "codex") installCodex();
else if (target === "vscode") installVSCode();
else if (target === "antigravity")
  installLocal(
    join(homedir(), ".gemini", "config", "plugins"),
    "Restart the Antigravity App and start a new conversation.",
  );
else
  installLocal(
    join(homedir(), ".cursor", "plugins", "local"),
    "In Grok Build, run Developer: Reload Window and start a new chat.",
  );

function installVSCode() {
  const folder = join(root, packages.vscode.dir);
  const result = spawnSync("copilot", ["plugin", "install", folder], {
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error(
      (result.error?.code === "ENOENT"
        ? "GitHub Copilot CLI was not found."
        : "Copilot plugin installation failed.") +
        "\nIn VS Code, run Chat: Install Plugin from Source and paste this folder path:\n" +
        folder,
    );
    process.exit(result.status ?? 1);
  }
  console.log(
    "Reload VS Code, check Agent Progress under Agent Customizations → Plugins and start a new Copilot chat.",
  );
}

function installLocal(local, next) {
  const pkg = packages[target];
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
    for (const file of filesFor(pkg)) {
      const out = join(temp, file);
      mkdirSync(dirname(out), { recursive: true });
      copyFileSync(join(root, pkg.dir, file), out);
    }
    // GUI apps may not inherit the shell's Node version manager or PATH.
    const configPath = join(temp, pkg.config);
    const config = JSON.parse(readFileSync(configPath, "utf8"));
    for (const server of Object.values(config.mcpServers)) {
      server.command = process.execPath;
    }
    writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
    renameSync(temp, dest);
  } catch (error) {
    rmSync(temp, { recursive: true, force: true });
    throw error;
  }
  console.log("Installed Agent Progress in " + dest + "\n" + next);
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
