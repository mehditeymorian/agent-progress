# Developing Agent Progress

[← Agent Progress](../README.md) · [Client setup](installation.md) · [Sharing and submissions](distribution.md)

## Run locally

Use Node.js 24 or 22.21+, pnpm 12 and Google Chrome.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm dev
```

- `pnpm dev` opens the development server with labeled sample data.
- `pnpm test` rebuilds the packages and launches the MCP servers in isolated profiles.
- The Chrome test mounts the real widget, updates tasks through MCP, restarts the server and checks the restored card.
- For a native smoke test, use the [example prompt](../README.md#try-it-in-a-new-chat). Watch one card update, then reopen the conversation and check its final state.

Earlier AI-generated chat illustrations are available in [light](images/chat-light.png) and [dark](images/chat-dark.png) themes.

## Build a release

```sh
pnpm release
```

Requires `zip`. The output is `releases/agent-progress-<version>.zip`. The older `pnpm release:codex` command is an alias.

| Client | Manifest | Discovery |
| --- | --- | --- |
| Codex | [plugin.json](../plugins/agent-progress/plugin.json) | [Codex marketplace](../.agents/plugins/marketplace.json) |
| Copilot | [plugin.json](../plugins/vscode/plugin.json) | [GitHub marketplace](../.github/plugin/marketplace.json) |
| Antigravity | [plugin.json](../plugins/antigravity/plugin.json) | [Native MCP config](../plugins/antigravity/mcp_config.json) |
| Grok Build | [plugin.json](../plugins/grok-build/.cursor-plugin/plugin.json) | [Grok marketplace](../.cursor-plugin/marketplace.json) |

1. Edit the [shared skill](../plugins/agent-progress/skills/agent-progress/SKILL.md) in the Codex package. The build copies it, the server, widget and license files to the other plugin folders.
2. Keep the package, plugin manifests, server and widget versions in sync. [Grok Build](https://docs.grok.com/build/agents-window/reference/plugins) expands `${CURSOR_PLUGIN_ROOT}`. The other clients use `${PLUGIN_ROOT}`.
3. Commit the complete plugin directories and catalogs. Each package must work when installed on its own.

## MCP tools

| Tool | Purpose |
| --- | --- |
| `create_execution` | Start one run. Only this tool requests a card. |
| `add_task` | Append a task with a stable ID. |
| `update_task` | Record a change, error or duration. |
| `update_tasks` | Apply a batch of task updates atomically. |
| `get_execution` | Read a run, including task details and errors. |
| `finish_execution` | Close a run permanently. |
| `list_executions` | Read 30 recent runs per page with `offset`. |

### Example calls

Start with `create_execution`.

```json
{
  "requestId": "run42-start",
  "title": "Verify the build",
  "tasks": [{ "id": "build", "title": "Build", "status": "running" }]
}
```

Pass the returned `id` to `update_task` as `executionId`. Only send measured values.

```json
{
  "executionId": "<uuid>",
  "requestId": "run42-build",
  "task": { "id": "build", "status": "completed", "durationMs": 9400 },
  "metrics": { "passed": 5 }
}
```

- Use a unique `requestId` for every write. Repeating an identical request returns current state without repeating the change. Set `expectedVersion` to reject stale writes.
- Batch updates use `tasks`. Metrics are absolute counts for `filesModified`, `passed` and `failed`.
- Tasks can be pending, running, completed, blocked, failed, retrying, skipped or cancelled. A status change clears the old error and duration.
- Finish successfully only when every task is completed or skipped. Failure and cancellation preserve the last recorded states.
- Executions hold up to 300 tasks and must stay below 180 KB serialized. Older nested entries appear as a flat list in insertion order.

### Live updates

The [MCP Apps bridge](https://modelcontextprotocol.io/extensions/apps/overview) delivers the initial result. The widget calls `get_execution` with `executionId` and `knownVersion`. An unchanged version returns `{"unchanged":true}`.

- Default interval is 3 seconds. Set `VITE_REFRESH_MS` to 1000–30000 at build time.
- Polling backs off to 3× the interval for unchanged results and up to 60 seconds for errors.
- Finished runs stop polling. A remounted card needs the host to replay its original result.
- Text-only clients can request snapshots. Earlier chat messages stay unchanged.

## Optional AGENTS.md instructions

The plugin includes a skill. Use this snippet if you want an explicit project rule.

```md
For multi-step work, use Agent Progress when available.
Call create_execution once with a concise title and a flat checklist.
Save the returned id as executionId. Give tasks stable short IDs.
Use a fresh requestId for every write and reuse it only for identical retries.
Update tasks as work happens with update_task or atomic update_tasks.
Keep one task running unless work actually overlaps. Use add_task for new work.
Record blockers, failures and retries honestly. Report only measured metrics.
Call get_execution when resuming. Call finish_execution when done.
If the client shows no card, give a short text checklist.
```
