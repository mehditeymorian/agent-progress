import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  existsSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const codexRoot = resolve(
  json(".agents/plugins/marketplace.json").plugins[0].source.path,
);
const version = json("package.json").version;

// Resolve only variables documented by the selected host. Passing the other
// host's placeholder was the original failure, even with a valid server bundle.
function launch(root, host) {
  const grok = host === "grok";
  const manifest = json(
    join(root, grok ? ".cursor-plugin/plugin.json" : "plugin.json"),
  );
  assert.equal(manifest.name, "agent-progress");
  assert.equal(manifest.version, version);
  const skill = join(
    root,
    manifest.skills ?? "skills",
    "agent-progress",
    "SKILL.md",
  );
  assert.match(readFileSync(skill, "utf8"), /create_execution/);
  const configFile =
    host === "antigravity"
      ? "mcp_config.json"
      : (manifest.mcpServers ?? "mcp.json");
  const servers = json(join(root, configFile)).mcpServers;
  const serverKey = host === "antigravity" ? "progress" : "agent_progress";
  assert.deepEqual(Object.keys(servers), [serverKey]);
  const config = servers[serverKey];
  assert.match(
    readFileSync(join(root, "README.md"), "utf8"),
    /Use Agent Progress/,
  );
  if (host === "antigravity") assert(existsSync(join(root, manifest.logo)));
  if (host === "vscode") assert.equal(config.type, "stdio");
  const expand = (value) =>
    value.replaceAll(
      grok ? "${CURSOR_PLUGIN_ROOT}" : "${PLUGIN_ROOT}",
      () => root,
    );
  const args = config.args.map(expand);
  const cwd = expand(config.cwd);
  assert.equal(cwd, root);
  assert.equal(args.length, 1);
  assert(existsSync(args[0]), args[0]);
  return { ...config, args, cwd };
}

test("Grok GitHub import discovers a standalone plugin through its marketplace", async () => {
  const market = json(".cursor-plugin/marketplace.json");
  assert.match(market.name, /^[a-z0-9-]+$/);
  assert.ok(market.owner.name);
  const entries = market.plugins.filter(
    (item) => item.name === "agent-progress",
  );
  assert.equal(entries.length, 1);
  const { source } = entries[0];
  assert.match(source, /^plugins\/[a-z0-9-]+$/);
  const home = mkdtempSync(join(tmpdir(), "Grok Marketplace "));
  const root = join(home, "agent-progress");
  const client = new Client({ name: "marketplace-test", version: "1" });
  try {
    // Simulate the importer extracting only the directory named by source.
    cpSync(source, root, { recursive: true });
    const grok = launch(root, "grok");
    const codex = launch(codexRoot, "codex");
    assert.equal(grok.command, "node");
    assert.equal(codex.command, "node");
    assert.equal(grok.args[0], join(root, "server.mjs"));
    assert.deepEqual(readFileSync(grok.args[0]), readFileSync(codex.args[0]));
    await client.connect(
      new StdioClientTransport({
        ...grok,
        env: {
          ...grok.env,
          HOME: home,
          USERPROFILE: home,
          PATH: process.env.PATH,
        },
      }),
    );
    assert.equal(client.getServerVersion().version, version);
    const tools = await client.listTools();
    const uri = tools.tools.find((t) => t.name === "create_execution")._meta.ui
      .resourceUri;
    const resource = await client.readResource({ uri });
    assert.equal(
      resource.contents[0].text,
      readFileSync(join(codexRoot, "index.html"), "utf8"),
    );
    assert(existsSync(join(home, ".agent-progress", "grok-build.sqlite")));
  } finally {
    await client.close();
    rmSync(home, { recursive: true, force: true });
  }
});

test("VS Code installer passes the plugin folder to Copilot and reports missing CLI", () => {
  const home = mkdtempSync(join(tmpdir(), "Copilot CLI "));
  const install = () =>
    spawnSync(process.execPath, ["install.mjs", "vscode"], {
      env: { HOME: home, USERPROFILE: home, PATH: home },
      encoding: "utf8",
    });
  try {
    const missing = install();
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /Chat: Install Plugin from Source/);
    assert(missing.stderr.includes(resolve("plugins/vscode")));
    writeFileSync(
      join(home, "copilot"),
      '#!/bin/sh\nprintf "%s\\n" "$@" > "$HOME/args"\n',
      { mode: 0o755 },
    );
    const result = install();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      readFileSync(join(home, "args"), "utf8").trim().split("\n"),
      ["plugin", "install", resolve("plugins/vscode")],
    );
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("Four standalone packages serve the same card with isolated histories", async () => {
  const home = mkdtempSync(join(tmpdir(), "Agent Progress "));
  const env = { HOME: home, USERPROFILE: home, PATH: process.env.PATH };
  const clients = [];
  function installLocal(host, path) {
    const install = () =>
      spawnSync(process.execPath, ["install.mjs", host], {
        env,
        encoding: "utf8",
      });
    const result = install();
    assert.equal(result.status, 0, result.stderr);
    const root = join(home, path, "agent-progress");
    const config = launch(root, host);
    assert.equal(config.command, process.execPath);
    assert(!existsSync(join(root, "plugins", "agent-progress", "mcp.json")));
    const retry = install();
    assert.notEqual(retry.status, 0);
    assert.match(retry.stderr, /left unchanged/);
    assert.deepEqual(launch(root, host), config);
    return config;
  }
  try {
    const market = json(".github/plugin/marketplace.json");
    assert.equal(market.name, "agent-progress-tools");
    const entry = market.plugins.find((p) => p.name === "agent-progress");
    assert.equal(entry.source, "./plugins/vscode");
    const vsRoot = join(home, "VS Code", "agent-progress");
    cpSync(entry.source, vsRoot, { recursive: true });
    const configs = [
      launch(codexRoot, "codex"),
      installLocal("grok", ".cursor/plugins/local"),
      installLocal("antigravity", ".gemini/config/plugins"),
      launch(vsRoot, "vscode"),
    ];
    for (const config of configs) {
      assert.deepEqual(
        readFileSync(config.args[0]),
        readFileSync(join(codexRoot, "server.mjs")),
      );
      const client = new Client({ name: "packaging", version: "1" });
      clients.push(client);
      await client.connect(
        new StdioClientTransport({ ...config, env: { ...env, ...config.env } }),
      );
      assert.equal(client.getServerVersion().version, version);
      const list = await client.callTool({
        name: "list_executions",
        arguments: {},
      });
      assert.deepEqual(list.structuredContent.runs, []);
      const created = await client.callTool({
        name: "create_execution",
        arguments: { requestId: "same-key", title: config.cwd },
      });
      assert.equal(created.structuredContent.title, config.cwd);
      const tools = await client.listTools();
      const uri = tools.tools.find((tool) => tool.name === "create_execution")
        ._meta.ui.resourceUri;
      const resource = await client.readResource({ uri });
      assert.equal(
        resource.contents[0].text,
        readFileSync(join(codexRoot, "index.html"), "utf8"),
      );
    }
    for (const [i, client] of clients.entries()) {
      const list = await client.callTool({
        name: "list_executions",
        arguments: {},
      });
      assert.deepEqual(
        list.structuredContent.runs.map((r) => r.title),
        [configs[i].cwd],
      );
    }
    for (const db of [
      "progress.sqlite",
      "grok-build.sqlite",
      "antigravity.sqlite",
      "vscode.sqlite",
    ])
      assert(existsSync(join(home, ".agent-progress", db)));
  } finally {
    await Promise.all(clients.map((c) => c.close()));
    rmSync(home, { recursive: true, force: true });
  }
});
