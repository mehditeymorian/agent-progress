import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  registerAppResource,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import express from "express";
import { z } from "zod";
import { homedir } from "node:os";
import { join } from "node:path";
process.umask(0o077);
const dataDir = join(homedir(), ".agent-progress");
if (!process.env.PROGRESS_DB)
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const host = process.env.AGENT_PROGRESS_HOST;
const database =
  host && ["grok-build", "antigravity", "vscode"].includes(host)
    ? host + ".sqlite"
    : "progress.sqlite";
const db = new DatabaseSync(process.env.PROGRESS_DB || join(dataDir, database));
db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,data TEXT,updated INTEGER);
CREATE TABLE IF NOT EXISTS requests(key TEXT PRIMARY KEY,args TEXT,id TEXT);`);
const title = z.string().trim().min(1).max(500),
  key = z.string().min(1).max(128);
const status = z.enum([
  "pending",
  "running",
  "completed",
  "blocked",
  "failed",
  "retrying",
  "skipped",
  "cancelled",
]);
const patch = z.strictObject({
  id: key,
  title: title.optional(),
  status: status.optional(),
  details: z.string().max(4000).optional(),
  error: z.string().max(4000).optional(),
  durationMs: z.int().nonnegative().optional(),
});
const task = patch.extend({ title });
const metrics = z.strictObject({
  filesModified: z.int().nonnegative().optional(),
  passed: z.int().nonnegative().optional(),
  failed: z.int().nonnegative().optional(),
});
const terminal = z.enum(["completed", "failed", "cancelled"]);
export type Task = z.infer<typeof task> & { status: z.infer<typeof status> };
export type Run = {
  id: string;
  title: string;
  tasks: Task[];
  version: number;
  status: "running" | z.infer<typeof terminal>;
  started: number;
  updated: number;
  metrics: z.infer<typeof metrics>;
};
const ref = { executionId: z.uuid() },
  write = { requestId: key },
  edit = {
    ...ref,
    ...write,
    expectedVersion: z.int().optional(),
    metrics: metrics.optional(),
  };
const uri = "ui://progress/checklist-v3.html";
const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg);
}
function read(id: string): Run {
  const row = db.prepare("SELECT data FROM runs WHERE id=?").get(id);
  check(row, "Unknown execution");
  const run: Run = JSON.parse(String(row.data));
  // Older executions may have nested tasks. Keep all records in insertion order.
  for (const task of run.tasks)
    delete (task as Task & { parentId?: string }).parentId;
  return run;
}
function add(r: Run, t: z.infer<typeof task>) {
  check(
    r.tasks.length < 300 && !r.tasks.some((x) => x.id === t.id),
    "Duplicate task or limit reached",
  );
  r.tasks.push({ ...t, status: t.status ?? "pending" });
}
function update(r: Run, p: z.infer<typeof patch>) {
  const t = r.tasks.find((x) => x.id === p.id);
  check(t, "Unknown task");
  if (p.status && p.status !== t.status) {
    delete t.error;
    delete t.durationMs;
  }
  Object.assign(t, p);
}
function mutate(
  a: {
    requestId: string;
    executionId?: string;
    expectedVersion?: number;
    metrics?: Run["metrics"];
  },
  fn: (r: Run) => void,
) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const prev = db
      .prepare("SELECT * FROM requests WHERE key=?")
      .get(a.requestId);
    const args = JSON.stringify(a);
    if (prev) {
      check(prev.args === args, "Request ID reused with different arguments");
      return read(String(prev.id));
    }
    const now = Date.now();
    const r: Run = a.executionId
      ? read(a.executionId)
      : {
          id: randomUUID(),
          title: "",
          status: "running",
          tasks: [],
          metrics: {},
          version: 0,
          started: now,
          updated: now,
        };
    check(r.status === "running", "Execution closed");
    check(
      a.expectedVersion === undefined || a.expectedVersion === r.version,
      "Version conflict",
    );
    fn(r);
    Object.assign(r.metrics, a.metrics);
    r.updated = now;
    r.version++;
    const data = JSON.stringify(r);
    check(Buffer.byteLength(data) < 180000, "Execution size limit reached");
    db.prepare("INSERT OR REPLACE INTO runs VALUES(?,?,?)").run(
      r.id,
      data,
      now,
    );
    db.prepare("INSERT INTO requests VALUES(?,?,?)").run(
      a.requestId,
      args,
      r.id,
    );
    db.exec("COMMIT");
    return r;
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK");
  }
}
function server() {
  const s = new McpServer({ name: "agent-progress", version: "1.3.0" });
  registerAppResource(s, "Agent Progress", uri, {}, async () => ({
    contents: [
      {
        uri,
        mimeType: RESOURCE_MIME_TYPE,
        text: html,
        _meta: { ui: { prefersBorder: false } },
      },
    ],
  }));
  function tool<S extends z.ZodRawShape>(
    name: string,
    description: string,
    inputSchema: S,
    fn: (a: z.infer<z.ZodObject<S>>) => Record<string, unknown>,
    readOnlyHint = false,
  ) {
    s.registerTool(
      name,
      {
        description:
          description +
          (readOnlyHint
            ? ""
            : " Use a fresh globally unique requestId per write. Reuse it only for identical retries."),
        inputSchema,
        annotations: {
          readOnlyHint,
          destructiveHint: false,
          openWorldHint: false,
          idempotentHint: true,
        },
        ...(name === "create_execution"
          ? {
              _meta: { ui: { resourceUri: uri }, "openai/outputTemplate": uri },
            }
          : {}),
      },
      ((args: z.infer<z.ZodObject<S>>) => {
        try {
          const result = fn(args);
          const r = result as Run;
          const text = r.tasks
            ? [
                r.title + " · " + r.status + " · " + r.id + " v" + r.version,
                ...r.tasks.map(
                  (t) =>
                    t.status +
                    " [" +
                    t.id +
                    "] " +
                    t.title +
                    (t.error ? " — " + t.error : ""),
                ),
              ].join("\n")
            : JSON.stringify(result);
          return {
            content: [{ type: "text", text }],
            structuredContent: result,
          };
        } catch (e) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: e instanceof Error ? e.message : "Request failed",
              },
            ],
          };
        }
      }) as any,
    );
  }
  tool(
    "create_execution",
    "Start Agent Progress once. Use a short sentence describing the goal as the visible card title. Supply a flat list of main tasks with stable IDs. Put supporting steps in details.",
    { ...write, title, tasks: z.array(task).max(300).optional() },
    (a) =>
      mutate(a, (r) => {
        r.title = a.title;
        a.tasks?.forEach((t) => add(r, t));
      }),
  );
  tool("add_task", "Append a task.", { ...edit, task }, (a) =>
    mutate(a, (r) => add(r, a.task)),
  );
  tool(
    "update_task",
    "Record observed progress.",
    { ...edit, task: patch },
    (a) => mutate(a, (r) => update(r, a.task)),
  );
  tool(
    "update_tasks",
    "Apply atomic progress updates.",
    { ...edit, tasks: z.array(patch).max(300) },
    (a) => mutate(a, (r) => a.tasks.forEach((p) => update(r, p))),
  );
  tool(
    "get_execution",
    "Read current progress.",
    { ...ref, knownVersion: z.int().optional() },
    (a) => {
      const r = read(a.executionId);
      return r.version === a.knownVersion ? { unchanged: true } : r;
    },
    true,
  );
  tool(
    "finish_execution",
    "Close execution permanently. Resolve all tasks before success.",
    { ...edit, status: terminal },
    (a) =>
      mutate(a, (r) => {
        if (a.status === "completed")
          check(
            r.tasks.every((t) => ["completed", "skipped"].includes(t.status)),
            "Unresolved tasks",
          );
        r.status = a.status;
      }),
  );
  tool(
    "list_executions",
    "Recent executions.",
    { offset: z.int().nonnegative().optional() },
    (a) => ({
      runs: db
        .prepare(
          "SELECT id,json_extract(data,'$.title') title,json_extract(data,'$.status') status,updated FROM runs ORDER BY updated DESC,id LIMIT 30 OFFSET ?",
        )
        .all(a.offset ?? 0),
    }),
    true,
  );
  return s;
}
if (process.argv.includes("--http")) {
  const app = express();
  app.post("/mcp", express.json({ limit: "1mb" }), async (req, res) => {
    if (
      req.headers.origin ||
      !["localhost", "127.0.0.1", process.env.PUBLIC_HOST]
        .filter(Boolean)
        .includes(req.hostname)
    ) {
      res.sendStatus(403);
      return;
    }
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    const s = server();
    res.on("close", () => void s.close());
    await s.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });
  app.all("/mcp", (_, res) => res.sendStatus(405));
  const port = Number(process.env.PORT || 8787);
  app.listen(port, "127.0.0.1", () =>
    console.error(
      "Agent Progress listening at http://127.0.0.1:" + port + "/mcp",
    ),
  );
} else await server().connect(new StdioServerTransport());
