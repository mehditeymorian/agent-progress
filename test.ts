import { DatabaseSync } from "node:sqlite";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const db = mkdtempSync(tmpdir() + "/progress-") + "/test.sqlite";
async function connect() {
  const c = new Client({ name: "test", version: "1" });
  await c.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [
        process.env.AGENT_PROGRESS_TEST_CLI ||
          "plugins/agent-progress/server.mjs",
      ],
      env: { PROGRESS_DB: db },
    }),
  );
  return c;
}
let c = await connect();
const call = async (
  name: string,
  args: Record<string, unknown>,
  error = false,
) => {
  const result = await c.callTool({ name, arguments: args });
  assert.equal(!!result.isError, error, JSON.stringify(result.content));
  return result.structuredContent as any;
};
const browser = await chromium.launch({ channel: "chrome" });
try {
  const tools = (await c.listTools()).tools;
  assert.equal(tools.length, 7);
  assert.deepEqual(
    tools.filter((t) => t._meta?.ui).map((t) => t.name),
    ["create_execution"],
  );
  const html = String(
    (
      (await c.readResource({ uri: "ui://progress/checklist-v3.html" }))
        .contents[0] as { text: string }
    ).text,
  );
  const title =
    "I’ll verify the checkout flow and prepare the release preview.";
  const initial = await c.callTool({
    name: "create_execution",
    arguments: {
      requestId: "1",
      title,
      tasks: [{ id: "a", title: "Long".repeat(90), status: "running" }],
    },
  });
  const executionId = (initial.structuredContent as any).id;
  assert(executionId);
  const other = await call("create_execution", {
    requestId: "2",
    title: "Other",
  });
  assert.notEqual(other.id, executionId);
  let polls = 0;
  async function mount(theme: string, width: number) {
    const page = await browser.newPage({ viewport: { width, height: 700 } });
    page.setDefaultTimeout(11000);
    page.on("pageerror", console.error);
    await page.exposeFunction("invoke", (a: any) => {
      polls++;
      return c.callTool(a);
    });
    await page.evaluate("window.__name = fn => fn");
    await page.setContent(
      "<style>*{margin:0;border:none}iframe{width:100%;height:700px}</style><iframe></iframe>",
    );
    await page.evaluate(
      ({ html, initial, theme }) => {
        const frame = document.querySelector("iframe")!;
        window.onmessage = async ({ data: m }) => {
          function send(data: any) {
            return frame.contentWindow!.postMessage(
              { jsonrpc: "2.0", ...data },
              "*",
            );
          }
          if (m.method === "ui/notifications/size-changed" && m.params.height) {
            frame.style.height = m.params.height + "px";
            frame.dataset.sized = "true";
          }
          if (m.method === "ui/initialize")
            send({
              id: m.id,
              result: {
                protocolVersion: m.params.protocolVersion,
                hostInfo: { name: "test", version: "1" },
                hostCapabilities: { serverTools: {} },
                hostContext: { theme },
              },
            });
          if (m.method === "ui/notifications/initialized")
            send({ method: "ui/notifications/tool-result", params: initial });
          if (m.method === "tools/call")
            send({ id: m.id, result: await (window as any).invoke(m.params) });
        };
        frame.srcdoc = html;
      },
      { html, initial, theme },
    );
    const f = page.frameLocator("iframe");
    await f.getByRole("timer").waitFor();
    const heading = f.getByRole("heading", {
      level: 2,
      name: title,
      exact: true,
    });
    await heading.waitFor();
    const layout = await heading.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        bottom: rect.bottom,
        lines: rect.height / parseFloat(getComputedStyle(el).lineHeight),
        listTop: document.querySelector("ul")!.getBoundingClientRect().top,
      };
    });
    assert(layout.bottom <= layout.listTop);
    if (width === 320) assert(layout.lines > 1);
    assert.equal(await f.getByRole("region", { name: title }).count(), 1);
    assert.equal(
      await f.locator("button, select, progress, [role=progressbar]").count(),
      0,
    );
    assert(
      await f
        .locator("html")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    assert.equal(
      await f.locator("html").evaluate((el) => el.style.colorScheme),
      theme,
    );
    await page.locator("iframe[data-sized]").waitFor();
    await page.waitForFunction(() => {
      const frame = document.querySelector("iframe")!;
      const rect = frame.contentDocument
        ?.querySelector("section")
        ?.getBoundingClientRect();
      return rect && Math.abs(frame.clientHeight - rect.bottom - 24) < 1.1;
    });
    const card = await f.locator("section").evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        shadow: getComputedStyle(el).boxShadow,
        left: rect.left,
        right: rect.right,
      };
    });
    assert.notEqual(card.shadow, "none");
    assert(card.left > 0 && card.right < width);
    return { f, page };
  }
  const { f, page } = await mount("light", 320);
  const spinner = f.locator(".running svg").first();
  assert.equal(
    await spinner.evaluate((el) => getComputedStyle(el).animationName),
    "spin",
  );
  const timer = f.getByRole("timer");
  const start = await timer.innerText();
  await page.waitForTimeout(1200);
  assert.notEqual(await timer.innerText(), start);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await spinner.evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );

  await call(
    "update_tasks",
    {
      executionId,
      requestId: "invalid",
      tasks: [
        { id: "a", status: "failed" },
        { id: "unknown", status: "completed" },
      ],
    },
    true,
  );
  assert.deepEqual(
    await call("get_execution", { executionId, knownVersion: 1 }),
    { unchanged: true },
  );
  await call(
    "finish_execution",
    { executionId, requestId: "early", status: "completed" },
    true,
  );
  await call(
    "add_task",
    {
      executionId,
      requestId: "nested",
      task: { id: "child", title: "Nested", parentId: "a" },
    },
    true,
  );
  const args = {
    executionId,
    requestId: "3",
    task: { id: "b", title: "Dynamic", status: "failed", error: "Timeout" },
  };
  await call("add_task", args);
  assert.equal((await call("add_task", args)).version, 2);
  await f.locator("li.failed, li .failed").first().waitFor();
  assert.equal(await f.locator("li").count(), 2);
  await call("update_task", {
    executionId,
    requestId: "4",
    task: { id: "b", status: "retrying" },
  });
  await f.getByText("retrying", { exact: true }).waitFor({ state: "attached" });
  await call("update_tasks", {
    executionId,
    requestId: "5",
    tasks: ["a", "b"].map((id) => ({ id, status: "completed" })),
  });
  await call("finish_execution", {
    executionId,
    requestId: "6",
    status: "completed",
  });
  await f.locator("li .completed").nth(1).waitFor();
  assert.equal(await f.getByRole("heading").innerText(), title);
  const finalTime = await timer.innerText();
  await page.close();
  await c.close();
  const legacy = new DatabaseSync(db);
  const tasks = [
    { id: "p", title: "First", status: "completed" },
    { id: "q", title: "Second", status: "pending", parentId: "p" },
  ];
  legacy
    .prepare("UPDATE runs SET data=? WHERE id=?")
    .run(JSON.stringify({ ...other, tasks }), other.id);
  legacy.close();
  c = await connect();
  assert.equal((await call("list_executions", {})).runs.length, 2);
  assert.deepEqual(
    (await call("get_execution", { executionId: other.id })).tasks,
    [tasks[0], { id: "q", title: "Second", status: "pending" }],
  );
  const dark = await mount("dark", 720);
  await dark.f.locator("li .completed").nth(1).waitFor();
  const count = polls;
  await new Promise((resolve) => setTimeout(resolve, 3400));
  assert.equal(polls, count);
  assert.equal(await dark.f.getByRole("timer").innerText(), finalTime);
  console.log("Lifecycle, bridge, remount and persistence passed");
} finally {
  await browser.close();
  await c.close();
}
