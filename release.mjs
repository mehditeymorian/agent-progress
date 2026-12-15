import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmdirSync,
} from "node:fs";
import { resolve } from "node:path";

const plugin = "plugins/agent-progress";
const { version } = JSON.parse(readFileSync(plugin + "/plugin.json", "utf8"));
if (
  !/^\d+\.\d+\.\d+$/.test(version) ||
  version !== JSON.parse(readFileSync("package.json", "utf8")).version
)
  throw Error("Check plugin and package versions");
const files = [
  "install.mjs",
  "README.md",
  "docs/images/chat-light.png",
  "docs/images/chat-dark.png",
  "LICENSE",
  ".agents/plugins/marketplace.json",
  ...[
    "LICENSE",
    "THIRD_PARTY_NOTICES.txt",
    "plugin.json",
    "mcp.json",
    "index.html",
    "server.mjs",
    "skills/agent-progress/SKILL.md",
  ].map((name) => plugin + "/" + name),
];
// Build a fresh archive so an older ZIP cannot retain obsolete files.
mkdirSync("releases", { recursive: true });
const temp = mkdtempSync("releases/.build-");
const target = resolve("releases", "agent-progress-codex-" + version + ".zip");
execFileSync("zip", ["-Xq", temp + "/plugin.zip", ...files]);
renameSync(temp + "/plugin.zip", target);
rmdirSync(temp);
console.log(target);
