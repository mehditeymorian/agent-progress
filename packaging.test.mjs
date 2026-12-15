import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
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
  const config = json(join(root, manifest.mcpServers ?? "mcp.json")).mcpServers
    .agent_progress;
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

test("Grok local copy launches independently and keeps Codex history separate", async () => {
  const home = mkdtempSync(join(tmpdir(), "Agent Progress "));
  const env = { HOME: home, USERPROFILE: home, PATH: process.env.PATH };
  const install = () =>
    spawnSync(process.execPath, ["install.mjs", "grok"], {
      env,
      encoding: "utf8",
    });
  const clients = [];
  try {
    const result = install();
    assert.equal(result.status, 0, result.stderr);
    const root = join(home, ".cursor", "plugins", "local", "agent-progress");
    const grok = launch(root, "grok");
    assert.equal(grok.command, process.execPath);
    assert(!existsSync(join(root, "plugins", "agent-progress", "mcp.json")));
    const retry = install();
    assert.notEqual(retry.status, 0);
    assert.match(retry.stderr, /left unchanged/);
    assert.deepEqual(launch(root, "grok"), grok);
    for (const config of [launch(codexRoot, "codex"), grok]) {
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
    for (const db of ["progress.sqlite", "grok-build.sqlite"])
      assert(existsSync(join(home, ".agent-progress", db)));
  } finally {
    await Promise.all(clients.map((c) => c.close()));
    rmSync(home, { recursive: true, force: true });
  }
});
