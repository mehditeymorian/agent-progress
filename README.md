# Agent Progress

One live checklist and a timer in your AI chat. See what the agent has finished, what’s running and where it got stuck.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-dark.png">
  <img src="docs/images/card-light.png" alt="A checklist titled I’ll verify the checkout flow before release, with two completed tasks and a running timer.">
</picture>

## Install

Choose your client. The plugin includes the server, card and skill. The server needs [Node.js](https://nodejs.org/en/download) 22.21+ or 24 on your client’s PATH. No build or API key needed.

### Codex

```sh
codex plugin marketplace add mehditeymorian/agent-progress
codex plugin add agent-progress@agent-progress-tools
```

### VS Code with GitHub Copilot

[Install in VS Code](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall%3Fsource%3Dmehditeymorian%252Fagent-progress%26plugin%3Dagent-progress) · [Other Copilot install options](docs/installation.md#vs-code-and-copilot)

### Google Antigravity

```sh
agy plugin install https://github.com/mehditeymorian/agent-progress/tree/main/plugins/antigravity
```

Use the **Antigravity App 2.34.0+** for the card. The IDE and CLI show text.

### Grok Build

In the **Agents Window**, open **Customize → Import Marketplace → From GitHub Repository**. Enter `mehditeymorian/agent-progress`, choose **User** and connect **Agent Progress**. Expect text updates.

## Try it in a new chat

> Use Agent Progress to review this repo, run its tests and summarize the findings. Update one checklist as you go.

The card follows the agent’s reported progress. History stays in a local SQLite database. [No card or missing tools?](docs/installation.md#troubleshooting)

[Client setup](docs/installation.md) · [Development and MCP tools](docs/development.md) · [License](LICENSE) · [Third-party notices](plugins/agent-progress/THIRD_PARTY_NOTICES.txt)
