import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { motion, MotionConfig } from "motion/react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Clock01Icon as Timer } from "@hugeicons/core-free-icons";
function Glyph({ icon }: { icon: IconSvgElement }) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={16}
      strokeWidth={1.5}
      color="currentColor"
      aria-hidden="true"
    />
  );
}
import type { Run, Task } from "./server.ts";
import "./style.css";
const ring = <circle cx="8" cy="8" r="6.25" />;
const marks = {
  pending: <circle cx="8" cy="8" r="6.25" strokeDasharray="2.41 2.5" />,
  running: (
    <>
      <g opacity=".2">{ring}</g>
      <path d="M8 1.75A6.25 6.25 0 0 1 14.25 8" />
    </>
  ),
  completed: (
    <>
      <circle cx="8" cy="8" r="7" stroke="none" fill="currentColor" />
      <path stroke="var(--surface)" d="m4.7 8.1 2.1 2.1 4.5-4.6" />
    </>
  ),
  blocked: (
    <>
      {ring}
      <path d="M6.3 5.8v4.4m3.4-4.4v4.4" />
    </>
  ),
  failed: (
    <>
      {ring}
      <path d="M8 4.6v4M8 11.1v.1" />
    </>
  ),
  retrying: <path d="M13.5 6A5.85 5.85 0 1 0 13 11M13.5 2.5V6H10" />,
  skipped: (
    <>
      {ring}
      <path d="m5.9 5.6 2.6 2.4-2.6 2.4M10.6 5.6v4.8" />
    </>
  ),
  cancelled: (
    <>
      {ring}
      <path d="m6 6 4 4m0-4-4 4" />
    </>
  ),
} satisfies Record<Task["status"], React.ReactNode>;
const live = (s: string) => ["running", "retrying"].includes(s);
function Icon({ s }: { s: Task["status"] }) {
  return (
    <span className={"inline-flex shrink-0 muted " + s} title={s}>
      <svg
        viewBox="0 0 16 16"
        stroke="currentColor"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={live(s) ? "animate-spin" : undefined}
      >
        <g key={s} className="status-mark">
          {marks[s]}
        </g>
      </svg>
      <span className="sr-only">{s}</span>
    </span>
  );
}
const seconds = (ms: number) =>
  Math.floor(ms / 60000) + "m " + Math.floor((ms / 1000) % 60) + "s";
const demo = window.parent === window && import.meta.env.DEV;
const app = new App(
  { name: "Agent Progress", version: "1.3.1" },
  {},
  { autoResize: false },
);
async function call(name: string, args: Record<string, unknown>) {
  const result = await app.callServerTool(
    { name, arguments: args },
    { timeout: 10000 },
  );
  if (result.isError || !result.structuredContent) throw Error();
  return result.structuredContent as Record<string, unknown>;
}
function Root() {
  const [run, set] = useState<Run>(),
    [warning, warn] = useState("");
  const id = run?.id;
  const interval = Math.min(
    30000,
    Math.max(1000, Number(import.meta.env.VITE_REFRESH_MS) || 3000),
  );
  useEffect(() => {
    if (demo) {
      const tasks: Task[] = [
        {
          id: "a",
          title: "Prepare release",
          status: "completed",
          durationMs: 4300,
        },
        {
          id: "c",
          title: "Run component tests",
          status: "completed",
          details: "12 assertions passed",
        },
        {
          id: "d",
          title: "Check payment flow",
          status: "running",
        },
        { id: "e", title: "Publish preview", status: "pending" },
      ];
      set({
        id: "sample",
        title: "I’ll verify the checkout flow before release.",
        tasks,
        status: "running",
        version: 1,
        started: Date.now(),
        updated: Date.now(),
        metrics: { passed: 12, filesModified: 3 },
      });
      return;
    }
    app.ontoolresult = (result) => {
      const r = result.structuredContent as Run;
      if (r?.id && r.tasks) {
        set((prev) =>
          prev?.id === r.id && prev.version > r.version ? prev : r,
        );
      }
    };
    function theme(t?: string) {
      document.documentElement.style.colorScheme = t || "light dark";
    }
    app.onhostcontextchanged = (c) => theme(c.theme);
    // Include the shadow gutter in the frame height even when the host sizes to content.
    const root = document.querySelector("main")!;
    const observer = new ResizeObserver(() => {
      void app
        .sendSizeChanged({
          height: Math.ceil(root.getBoundingClientRect().height),
        })
        .catch(() => {});
    });
    app
      .connect()
      .then(() => {
        theme(app.getHostContext()?.theme);
        observer.observe(root, { box: "border-box" });
      })
      .catch(() => warn("Bridge unavailable. Use get_execution."));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (demo || !id || run?.status !== "running") return;
    let stopped = false,
      timer: number,
      delay = interval,
      version = run.version;
    async function poll() {
      try {
        const result = await call("get_execution", {
          executionId: id,
          knownVersion: version,
        });
        if (stopped) return;
        warn("");
        if (!result.unchanged) {
          const next = result as Run;
          if (next.id !== id || !next.tasks) throw Error();
          version = next.version;
          set(next);
          delay = interval;
          if (next.status !== "running") return;
        } else delay = Math.min(delay * 1.3, interval * 3);
      } catch {
        if (stopped) return;
        warn("Refresh failed · Retrying");
        delay = Math.min(60000, delay * 2);
      }
      timer = window.setTimeout(poll, delay);
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [id, interval, run?.status]);
  return (
    <>
      {demo && <small className="block mb-2">Demo · Sample data</small>}
      {warning && <p role="alert">{warning}</p>}
      {run ? (
        <section aria-labelledby="execution-title">
          <h2 id="execution-title" dir="auto">
            {run.title}
          </h2>
          <ul aria-live="polite">
            {run.tasks.map((t) => (
              <motion.li
                key={t.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-start gap-3 py-2"
              >
                <Icon s={t.status} />
                <span
                  className={
                    live(t.status)
                      ? "font-medium"
                      : t.status === "completed" || t.status === "skipped"
                        ? "text-[var(--muted)]"
                        : ""
                  }
                >
                  {t.title}
                </span>
              </motion.li>
            ))}
          </ul>
          <Elapsed run={run} />
        </section>
      ) : (
        !warning && "Waiting for execution…"
      )}
    </>
  );
}
function Elapsed({ run }: { run: Run }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (run.status !== "running") return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [run.status]);
  return (
    <div
      role="timer"
      aria-label="Elapsed time"
      className="muted flex items-center gap-2 tabular-nums"
    >
      <Glyph icon={Timer} />
      {seconds(
        Math.max(
          0,
          (run.status === "running" ? now : run.updated) - run.started,
        ),
      )}
    </div>
  );
}
createRoot(document.querySelector("main")!).render(
  <MotionConfig reducedMotion="user">
    <Root />
  </MotionConfig>,
);
