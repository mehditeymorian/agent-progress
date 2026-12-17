# Agent Progress for Codex

Follow the agent’s work with a checklist and elapsed timer.

## Install

The local MCP server needs Node.js 24 or 22.21+ on the client’s PATH.

```sh
codex plugin marketplace add mehditeymorian/agent-progress
codex plugin add agent-progress@agent-progress-tools
```

Use desktop chat to see the checklist. The CLI can show text results.

## Try it

> Use Agent Progress to list the top-level folders, read the README and summarize this repository. Leave the files unchanged.

- The plugin provides one skill and seven MCP tools. The agent reports each change.
- The server writes task history to `~/.agent-progress/progress.sqlite` by default. Chats using the same database share access.
- No separate account or API key is required for Agent Progress. If the card is unavailable, ask for a text summary.

[Setup and troubleshooting](https://github.com/mehditeymorian/agent-progress/blob/main/docs/installation.md) · [License](LICENSE)
