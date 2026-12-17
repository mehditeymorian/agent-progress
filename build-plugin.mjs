import { build } from "esbuild";
import { dirname } from "node:path";
import { plugin as dest, packages, shared } from "./plugin-files.mjs";
import { copyFile, mkdir } from "node:fs/promises";

const result = await build({
  entryPoints: ["dist/server.js"],
  outfile: dest + "/server.mjs",
  platform: "node",
  target: "node22",
  format: "esm",
  bundle: true,
  metafile: true,
  minify: true,
  legalComments: "eof",
  banner: {
    js: 'import {createRequire} from "node:module";const require=createRequire(import.meta.url);',
  },
});
await copyFile("dist/index.html", dest + "/index.html");

// Collect notices from the packages actually included by esbuild.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const notices = new Map();
for (const path of [
  ...Object.keys(result.metafile.inputs),
  "node_modules/tailwindcss/index.css",
]) {
  const match = path.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (!match) continue;
  const dir = match[1];
  if (notices.has(dir)) continue;
  const pkg = JSON.parse(readFileSync(dir + "/package.json", "utf8"));
  const files = readdirSync(dir)
    .filter((name) => /^(licen[sc]e|notice|copying)(\..*)?$/i.test(name))
    .sort();
  if (!files.length) throw Error("Missing license for " + pkg.name);
  const text = files
    .map((name) => readFileSync(dir + "/" + name, "utf8").trim())
    .join("\n\n");
  notices.set(dir, "## " + pkg.name + " - " + pkg.version + "\n\n" + text);
}
const widget = readFileSync("dist/widget-licenses.md", "utf8");
writeFileSync(
  dest + "/THIRD_PARTY_NOTICES.txt",
  [widget.trim(), ...Array.from(new Set(notices.values())).sort()]
    .join("\n\n")
    .replace(/\r/g, "")
    .replace(/[ \t]+$/gm, "") + "\n",
);
await copyFile("LICENSE", dest + "/LICENSE");

// Every plugin must work without the repository or sibling directories.
for (const { dir } of Object.values(packages)) {
  if (dir === dest) continue;
  for (const name of shared) {
    const target = dir + "/" + name;
    await mkdir(dirname(target), { recursive: true });
    await copyFile(dest + "/" + name, target);
  }
}
