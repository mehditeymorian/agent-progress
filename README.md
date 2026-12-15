# Agent Progress for Codex

A live checklist and elapsed timer in the conversation. Codex reports real progress to a local SQLite database. The plugin includes a usage skill and the compiled MCP server and widget.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/chat-dark.png">
  <img src="docs/images/chat-light.png" alt="Agent Progress in a Codex conversation with two tasks complete, payment checks running, one pending task, and 1 minute 24 seconds elapsed." width="800">
</picture>

*AI-generated chat previews · [Light](docs/images/chat-light.png) · [Dark](docs/images/chat-dark.png)*

## Install

Use Node.js 24 or 22.21+ and a recent Codex with plugin support.

```sh
codex plugin marketplace add mehditeymorian/agent-progress
codex plugin add agent-progress@agent-progress-tools
```

Open a new Codex conversation and try

> Use Agent Progress to review this repository, run its tests, and summarize the findings.

### Alternative local installer

[Download the repository ZIP](https://github.com/mehditeymorian/agent-progress/archive/refs/heads/main.zip) and extract it, or clone the repository. From its folder run

```sh
node install.mjs
```

The installer detects the CLI bundled with the macOS desktop app. Keep the unpacked folder available for marketplace refreshes. Neither installation method requires a build, pnpm, an API key, a tunnel or changes to AGENTS.md.

Use the skill explicitly if Codex does not select it automatically. Clients without inline UI receive text results. If the desktop app cannot find Node, ensure node is on its PATH and restart it.

**Existing standalone installation** — The installer leaves an existing agent_progress registration alone. To switch, first inspect it with `codex mcp get agent_progress`. If it is the standalone server, run `codex mcp remove agent_progress`, then `node install.mjs`. Removing the registration leaves the database in place.

**Uninstall** — Run `codex plugin remove agent-progress@agent-progress-tools`, then `codex plugin marketplace remove agent-progress-tools` in a recent CLI. Keep the database if you want to resume prior tasks.

## Storage

The database is ~/.agent-progress/progress.sqlite unless PROGRESS_DB is set. History and write access are shared across conversations using the same database. Keep secrets out of task titles and details. Data persists until removed.

## Development

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm dev
```

Use pnpm 12 and Google Chrome. The development preview uses labeled sample data. The tests launch the bundled server and a Chrome MCP Apps test host. They verify live updates, layout, timer behavior and persistence. Native rendering can vary by Codex version.

For an older CLI without plugins, run `node cli.mjs codex` from the source checkout to register the standalone server.

## Releases

Run `pnpm release:codex` with the system `zip` utility installed. The release archive goes into the ignored `releases/` directory. Keep the marketplace manifest and the complete plugin directory under version control so users can install directly. Update the version in the package, plugin manifest, server and widget together. Rebuild before committing changes to the plugin.

## Optional agent instructions

```md
For multi-step work with agent_progress available, call create_execution once
before starting. Use a flat checklist of main tasks with stable short IDs.
Put supporting steps in task details. Save the returned id as executionId. Give every write a new
unique requestId and reuse it only for identical retries. Mark work running
when it starts. Use update_task or atomic update_tasks immediately after
verified changes. Report simultaneous running tasks only for parallel work.
Add discovered work with add_task. Record blockers, failures and retrying
explicitly. Supply only observed metrics.
Resolve all tasks before finish_execution with status completed. Use failed
or cancelled for final unsuccessful outcomes. On resume, call get_execution.
If the host shows no widget, maintain a concise Markdown checklist in chat.
```

## Protocol notes

- Example creation arguments are `{"requestId":"run42-start","title":"Verify build","tasks":[{"id":"build","title":"Build","status":"running"}]}`. Use globally unique request keys across runs. A replay returns current state without repeating the mutation.
- Send `{"executionId":"<uuid>","requestId":"run42-build","task":{"id":"build","status":"completed","durationMs":9400},"metrics":{"passed":5}}` to update_task only if these are observed values. Batch writes take tasks. add_task appends one main task. Metrics are absolute filesModified, passed and failed counts. State changes clear old error and duration. Optional expectedVersion rejects stale writes.
- All eight task states are supported. The widget shows only task titles, status icons and elapsed time. Inspect details and errors with get_execution. Older executions display all saved entries in insertion order without nesting. Final failure and cancellation preserve the last recorded task states. Closed executions are immutable. Limits are 300 tasks and under 180 KB serialized per execution.
- get_execution takes executionId and optional knownVersion. The bridge polls after host result delivery, backing off to three times the base interval (3000 ms by default, set VITE_REFRESH_MS from 1000 to 30000 at build time) on unchanged data and up to 60 seconds on errors. Final runs stop polling. Remount requires the host to replay the original result. Use list_executions for history in pages of 30 with offset.
- [Other MCP Apps clients](https://modelcontextprotocol.io/extensions/apps/overview) such as Claude Desktop may support inline resources. Clients need iframe initialization, tool result delivery and app-to-server tool calls for live updates. Plain MCP clients can query snapshots. No host automatically updates existing chat text.

## License

[ISC](LICENSE). See the [third-party notices](plugins/agent-progress/THIRD_PARTY_NOTICES.txt) for bundled dependencies.
