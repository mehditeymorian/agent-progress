# Agent Progress

Track multi-step work in **Codex**, **Grok Build desktop**, **Antigravity App** and **VS Code with GitHub Copilot**. In clients that render MCP Apps, one checklist and elapsed timer follow the task as the agent works. Other clients receive text updates.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-dark.png">
  <img src="docs/images/card-light.png" alt="A checklist titled I’ll verify the checkout flow before release, with two completed tasks and a running timer.">
</picture>

[Light demo](docs/images/card-light.png) · [Dark demo](docs/images/card-dark.png) · Earlier AI-generated chat examples in [light](docs/images/chat-light.png) and [dark](docs/images/chat-dark.png) themes

## Quick start

Use Node.js 24 or 22.21+ and a recent client with plugin support. [Download the repository ZIP](https://github.com/mehditeymorian/agent-progress/archive/refs/heads/main.zip) and extract it, or clone this repository. In a terminal in the extracted folder, run the command for your client.

| Client | Install | Next step |
| --- | --- | --- |
| Codex | `node install.mjs codex` | Open a new conversation. |
| Grok Build desktop (Agents Window) | `node install.mjs grok` | Run **Developer: Reload Window** from the command palette, then start a new chat. |
| Google Antigravity App 2.34.0+ | `node install.mjs antigravity` | Restart the App and open a conversation. |
| VS Code with Copilot | [Install in VS Code](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall%3Fsource%3Dmehditeymorian%252Fagent-progress%26plugin%3Dagent-progress) or use **Chat: Install Plugin from Source** → `plugins/vscode` | Reload VS Code and open a Copilot chat. |

You can install multiple clients on the same machine. The repository includes the compiled server, widget and agent skill. No build, pnpm, tunnel, API key or edits to AGENTS.md are required.

Try this in a fresh conversation with the plugin enabled.

> Use Agent Progress to review this repository, run its tests, and summarize the findings. Start one checklist and update it as you work.

If the skill isn't selected automatically, ask for Agent Progress by name. Clients without inline MCP Apps support receive text results.

### Google Antigravity App

The installer copies the plugin to `~/.gemini/config/plugins/agent-progress` and records the current Node executable. Alternatively, with Node available on your PATH, use [Antigravity's plugin CLI](https://antigravity.google/docs/plugins/) to run `agy plugin install ./plugins/antigravity`. Choose one installation method.

[Antigravity App 2.34.0 or later](https://antigravity.google/docs/mcp-apps/) supports inline MCP Apps. Antigravity IDE and the CLI receive text results. For a local copy, move the installed folder outside the plugins directory and restart the App to uninstall. Rerun the installer to update or change the Node path. For a CLI install, use `agy plugin uninstall agent-progress`.

### VS Code with GitHub Copilot

Use a current VS Code desktop release with Copilot enabled. The quick install link requires access to the GitHub repository and Copilot Agent Host. Review the plugin in VS Code before confirming. For manual setup, choose one [plugin installation method](https://code.visualstudio.com/docs/agent-customization/agent-plugins).

- **VS Code only** — Open the Command Palette with ⇧⌘P on macOS, run **Chat: Install Plugin from Source** and enter the absolute path to the extracted `plugins/vscode` folder. Choose User or Workspace scope and review the trust prompt.
- **With GitHub Copilot CLI** — Run `node install.mjs vscode`. This calls `copilot plugin install` on the local folder. VS Code discovers CLI-installed plugins. This also enables the plugin in Copilot CLI. Copilot CLI 1.0.127 still supports local directory installs but warns they are deprecated. Prefer the VS Code command or the GitHub marketplace for future versions.
- **From GitHub** — With repository access, run `copilot plugin marketplace add mehditeymorian/agent-progress` followed by `copilot plugin install agent-progress@agent-progress-tools`.

In **Agent Customizations → Plugins**, check that Agent Progress is enabled for Copilot. The server requires `node` on the host's PATH. If tools work but no card appears, check `chat.plugins.enabled`, the experimental [`chat.mcp.apps.enabled` setting](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) and your organization's permissions. Use the VS Code chat surface to check rendering. A successful CLI install only confirms plugin registration.

Uninstall through the Plugins page or run `copilot plugin uninstall agent-progress` for a CLI install. To refresh a local copy, reinstall from the updated folder.

### Grok Build desktop

The Agents Window may show only text even with a working server. Inline rendering is unconfirmed in Grok Build.

The installer copies the plugin to `~/.cursor/plugins/local/agent-progress`. It records the current Node executable in the installed copy so the desktop app can start it even when the shell uses a version manager. You can move the downloaded source folder afterward.

- **Import Marketplace** — In Customize, choose **From GitHub Repository**, enter `mehditeymorian/agent-progress`, and select **User**. After the marketplace loads, connect **Agent Progress**. The importer must have read access to the repository. If the import fails, check access to the [marketplace manifest](.cursor-plugin/marketplace.json) or use the local installer above.
- **Import from Disk** — Select `plugins/grok-build` inside the extracted repository. This folder contains its own manifest, skill, server and widget. Direct imports require `node` on the desktop app's PATH. Use one installation method at a time.
- **Replacing a failed install or updating** — Remove or disable any previous marketplace import. If the local plugin directory exists, move it outside `~/.cursor/plugins/local` first. The installer leaves existing folders untouched. Rerun the command and reload the window. Repeat this if the recorded Node executable moves.
- **Plugin missing** — Check that your workspace permits [local plugin imports](https://docs.grok.com/build/agents-window/plugins). The desktop installer targets the Agents Window. The separate `grok` terminal UI uses a different plugin location.
- **Uninstall** — Move the installed folder out of `~/.cursor/plugins/local` and reload the window.

### Codex

The local installer registers a marketplace and installs the plugin. `node install.mjs` still defaults to Codex. It also checks for a CLI bundled with the macOS desktop app. Keep the local checkout available for marketplace refreshes.

With a current Codex CLI, you can instead install directly from GitHub.

```sh
codex plugin marketplace add mehditeymorian/agent-progress
codex plugin add agent-progress@agent-progress-tools
```

- **Existing standalone installation** — Inspect it with `codex mcp get agent_progress`. To switch from a manual registration, run `codex mcp remove agent_progress` before installing the plugin.
- **Older CLI** — Run `node cli.mjs codex` from the source checkout for standalone MCP registration.
- **Uninstall** — Run `codex plugin remove agent-progress@agent-progress-tools`, then `codex plugin marketplace remove agent-progress-tools`.

## Storage

Each plugin stores history under `~/.agent-progress/`. Codex uses `progress.sqlite`, Grok Build uses `grok-build.sqlite`, Antigravity uses `antigravity.sqlite` and the VS Code/Copilot plugin uses `vscode.sqlite`. A server with `PROGRESS_DB` set uses that path instead. Within a database all connected conversations share history and write access. Keep secrets out of task titles and details. Uninstalling the plugin leaves history in place.

## Development

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm dev
```

Use pnpm 12 and Google Chrome. The development preview uses labeled sample data. Tests launch the packaged MCP servers, check local installation paths and separate histories in an isolated home, and exercise the live card, timer, layout and persistence through a Chrome MCP Apps host. For a native smoke test, use the quick start prompt. Check that the first card changes as later tools run, that only one card appears, and that reopening the chat restores the final state. The Chrome test cannot verify native desktop rendering or workspace permissions.

## Packaging

The [Codex marketplace](.agents/plugins/marketplace.json), [Grok Build marketplace](.cursor-plugin/marketplace.json) and [Copilot marketplace](.github/plugin/marketplace.json) point to their respective plugin directories. Antigravity uses its own [manifest](plugins/antigravity/plugin.json) and `mcp_config.json`. Every plugin folder is self-contained. [Grok Build expands `${CURSOR_PLUGIN_ROOT}`](https://docs.grok.com/build/agents-window/reference/plugins). The other three use `${PLUGIN_ROOT}`.

Edit the shared skill in `plugins/agent-progress`. The build copies it, the bundled server, widget and license files to the other packages. Run `pnpm release` with the system `zip` utility to build one archive in `releases/`. The previous `pnpm release:codex` command is an alias. Commit all plugin directories and marketplace manifests. Keep the package, plugin, server and widget versions in sync.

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
- All eight task states are supported. The card shows the execution title above the task list, with status icons and elapsed time. Inspect details and errors with get_execution. Older executions display all saved entries in insertion order without nesting. Final failure and cancellation preserve the last recorded task states. Closed executions are immutable. Limits are 300 tasks and under 180 KB serialized per execution.
- get_execution takes executionId and optional knownVersion. The bridge polls after host result delivery, backing off to three times the base interval (3000 ms by default, set VITE_REFRESH_MS from 1000 to 30000 at build time) on unchanged data and up to 60 seconds on errors. Final runs stop polling. Remount requires the host to replay the original result. Use list_executions for history in pages of 30 with offset.
- [Other MCP Apps clients](https://modelcontextprotocol.io/extensions/apps/overview) such as Claude Desktop may support inline resources. Clients need iframe initialization, tool result delivery and app-to-server tool calls for live updates. Plain MCP clients can query snapshots. No host automatically updates existing chat text.

## License

[ISC](LICENSE). See the [third-party notices](plugins/agent-progress/THIRD_PARTY_NOTICES.txt) for bundled dependencies.
