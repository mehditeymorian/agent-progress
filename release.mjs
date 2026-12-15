import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmdirSync,
} from "node:fs";
import { resolve } from "node:path";
import { plugin, grokPlugin, releaseFiles } from "./plugin-files.mjs";

const versionOf = (file) => JSON.parse(readFileSync(file, "utf8")).version;
const version = versionOf("package.json");
if (
  !/^\d+\.\d+\.\d+$/.test(version) ||
  [plugin + "/plugin.json", grokPlugin + "/.cursor-plugin/plugin.json"].some(
    (file) => versionOf(file) !== version,
  )
)
  throw Error("Check Codex, Grok Build and package versions");

// Always create a new archive so old files cannot survive an update.
mkdirSync("releases", { recursive: true });
const temp = mkdtempSync("releases/.build-");
const target = resolve("releases", "agent-progress-" + version + ".zip");
execFileSync("zip", ["-Xq", temp + "/plugin.zip", ...releaseFiles]);
renameSync(temp + "/plugin.zip", target);
rmdirSync(temp);
console.log(target);
