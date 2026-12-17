# Client setup

[← Quick start](../README.md#install) · [Troubleshooting](#troubleshooting) · [Storage](#storage)

Use one installation method per client. The GitHub commands register **this repository’s marketplace**. They do not require a public store listing.

| Client | Install check | In chat |
| --- | --- | --- |
| Codex | Installed through the Codex CLI from GitHub | Use desktop chat for the card. |
| VS Code and Copilot | Installed through Copilot CLI from GitHub | [MCP Apps](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) is experimental. Native rendering unverified. |
| Antigravity | Installed through Google’s CLI from GitHub | [App 2.34.0+](https://antigravity.google/docs/mcp-apps/) supports cards. Native rendering unverified. IDE and CLI return text. |
| Grok Build | Local package tested, tools reported working | Text only in the tested Agents Window. |

The live card, updates and remounts are tested in a Chrome MCP Apps host. A client must deliver the original tool result and allow calls back to the server.

## Codex

Use the [Codex marketplace commands](../README.md#codex) with a recent CLI. Check registration with `codex mcp list`.

- **Update** the CLI if `codex plugin` is missing. On macOS, the local installer below also checks the CLI bundled with the desktop app.
- **Switch from a manual installation** by inspecting `codex mcp get agent_progress` and removing the old registration with `codex mcp remove agent_progress` before installing the plugin.
- **Uninstall** with `codex plugin remove agent-progress@agent-progress-tools`, then `codex plugin marketplace remove agent-progress-tools`.

## VS Code and Copilot

The [VS Code install link](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall%3Fsource%3Dmehditeymorian%252Fagent-progress%26plugin%3Dagent-progress) requires Copilot Agent Host. Review the source and confirm installation.

<details>
<summary>Install with GitHub Copilot CLI</summary>

```sh
copilot plugin marketplace add mehditeymorian/agent-progress
copilot plugin install agent-progress@agent-progress-tools
```

[VS Code discovers CLI-installed plugins](https://code.visualstudio.com/docs/agent-customization/agent-plugins). Reload VS Code and check **Agent Customizations → Plugins**. This option enables the plugin in Copilot CLI too.

</details>

- **Install from disk** with **Chat: Install Plugin from Source** in the Command Palette. Select the extracted `plugins/vscode` directory and choose User or Workspace.
- **Uninstall** from the Plugins page or run `copilot plugin uninstall agent-progress` for CLI installs.
- **Update a local copy** by reinstalling the refreshed folder. Copilot CLI 1.0.127 warns that direct folder installs are deprecated. Prefer the marketplace.

## Antigravity

After the [GitHub install](../README.md#google-antigravity), run `agy plugin list`. Look for one skill and one MCP server, then open a new App conversation.

- **Upgrading from 1.3.0** — If you configured per-server permissions, update the Antigravity key from `agent_progress` to `progress`. Existing history stays in the same file.
- **Install from disk** with `agy plugin install ./plugins/antigravity`.
- **Uninstall** with `agy plugin uninstall agent-progress`. [Google’s plugin guide](https://antigravity.google/docs/plugins/) covers managing installed plugins.

## Grok Build

- **Install from disk** in Customize with **Import from Disk**. Select `plugins/grok-build`.
- **Reload** with **Developer: Reload Window** and start a new conversation.
- **Uninstall** by disconnecting the imported plugin. Disable existing marketplace copies before trying a local install.

[Workspace policies](https://docs.grok.com/build/agents-window/plugins) can restrict local imports. The `grok` terminal UI uses a different plugin location.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No tools | Confirm the plugin is enabled. Run `node --version` and check that the desktop app can find Node.js 24 or 22.21+. Restart the client. |
| Agent skips the checklist | Ask for Agent Progress by name. For repeat use, see the [optional AGENTS.md rule](development.md#optional-agentsmd-instructions). |
| Tools work but no card | Use desktop chat. In VS Code, check `chat.plugins.enabled`, `chat.mcp.apps.enabled` and workspace policy. Ask for the latest progress in text if needed. |
| Two checklists | Remove duplicate installs and start a new chat. |
| GitHub import fails | Check repository access or use a local copy below. |

### Local installers

[Download the ZIP](https://github.com/mehditeymorian/agent-progress/archive/refs/heads/main.zip), extract it and run one command from the extracted directory.

| Client | Command | What it does |
| --- | --- | --- |
| Codex | `node install.mjs codex` | Registers the local marketplace. Keep the directory for refreshes. |
| Antigravity | `node install.mjs antigravity` | Copies to `~/.gemini/config/plugins/agent-progress`. Restart the App. |
| Grok Build | `node install.mjs grok` | Copies to `~/.cursor/plugins/local/agent-progress`. Reload the window. |
| VS Code | `node install.mjs vscode` | Calls Copilot CLI’s legacy local install command. |

The Antigravity and Grok installers record the current Node executable. They leave existing folders untouched. To remove a local copy, move it outside the plugins directory. Rerun the installer to upgrade or change Node paths.

For older Codex builds, `node cli.mjs codex` in a built source checkout registers the standalone server. The default `node install.mjs` uses the Codex plugin installer.

## Storage

Each client package uses its own database under `~/.agent-progress/`.

| Codex | Antigravity | VS Code and Copilot | Grok Build |
| --- | --- | --- | --- |
| `progress.sqlite` | `antigravity.sqlite` | `vscode.sqlite` | `grok-build.sqlite` |

- A server with `PROGRESS_DB` set uses that file instead.
- Conversations sharing a database can read and write the same runs. Keep secrets out of task titles, details and errors.
- Uninstalling the plugin leaves history in place.
