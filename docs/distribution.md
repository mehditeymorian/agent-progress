# Sharing Agent Progress

[← Agent Progress](../README.md) · [Client setup](installation.md) · [Build a release](development.md#build-a-release)

The public GitHub repository already serves as an install source. A directory listing is a separate review process. Check each catalog for an existing entry before submitting.

## Copy for a listing

> Track an agent’s work in one live checklist with an elapsed timer. See completed steps, failures and retries in supported chats. Progress is reported by the agent and stored locally in SQLite.

| Field | Value |
| --- | --- |
| Plugin | `agent-progress` |
| Repository | [mehditeymorian/agent-progress](https://github.com/mehditeymorian/agent-progress) |
| Author | [mehditeymorian](https://github.com/mehditeymorian) |
| License | ISC |
| Keywords | `mcp`, `mcp-apps`, `agent-progress`, `productivity` |
| Runtime | Local stdio server with Node.js 24 or 22.21+ |
| Preview | [Light](images/card-light.png) · [Dark](images/card-dark.png) |

Use the version from the selected plugin manifest. For a pinned review, use the full SHA of the published commit or a release tag. Only claim native card support you have verified in that client.

## Vendor channels

### GitHub Copilot and VS Code

The [repository marketplace](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/create-and-share-plugin-marketplaces) powers the [VS Code install link](../README.md#vs-code-with-github-copilot).

1. Follow [Awesome Copilot’s external plugin process](https://github.com/github/awesome-copilot/blob/main/CONTRIBUTING.md#adding-external-plugins).
2. Open the [external plugin issue form](https://github.com/github/awesome-copilot/issues/new?template=external-plugin.yml) with path `plugins/vscode`.
3. Supply the immutable revision and matching version. The listing can load the README in that folder.

### Google Antigravity

1. Run `agy plugin validate ./plugins/antigravity --strict` and test the card in the App.
2. Follow the [marketplace checklist](https://antigravity.google/docs/build-plugins/#publish-to-the-antigravity-marketplace). The package includes its own manifest, logo and README.
3. Use the [partner intake form](https://forms.gle/2EX5RFYPoJe1UgxR9). Keep the GitHub install command available until the listing is live.

### Grok Build

Use the [submission checklist](https://docs.grok.com/build/agents-window/reference/plugins) and [marketplace publish page](https://cursor.com/marketplace/publish). Submit the public repository URL. The root `.cursor-plugin/marketplace.json` points to `plugins/grok-build`. Describe the observed text experience.

### OpenAI

- **Codex** users can install directly from our GitHub marketplace. [OpenAI Community Plugins](https://github.com/openai/community-plugins/blob/main/CONTRIBUTING.md) also reviews external contributions. That route requires a package in its repository, a Codex manifest, tests and a contributor agreement.
- **OpenAI Plugin Directory** [limits local MCP submissions to approved partners](https://developers.openai.com/plugins/deploy/desktop-only). Confirm eligibility before preparing a directory upload. The plugin depends on its local server.

## Community directories

| Destination | How to share |
| --- | --- |
| [Grok Build Directory](https://grok-build.directory/plugins/new) | Submit the plugin to the community catalog. |
| [Glama](https://glama.ai/mcp/servers) | Choose **Add Server** and use a GitHub account with [maintainer permissions](https://glama.ai/mcp/methodology). The server entry point is `plugins/agent-progress/server.mjs`. |
| [MCP Apps Directory](https://github.com/zriyansh/mcp-apps.directory/blob/main/contributing.md) | Propose a short link entry by pull request. Confirm the category fits the hosts tested. |
| [Awesome Codex Plugins](https://github.com/hashgraph-online/awesome-codex-plugins/blob/main/CONTRIBUTING.md) | First add a maintainer-approved `SECURITY.md`. The catalog reviews submissions and runs a scanner. |
| [Awesome MCP Servers](https://github.com/punkpeye/awesome-mcp-servers/blob/main/CONTRIBUTING.md) | Requires a Glama listing and a backlink before the pull request. |

For broader MCP client discovery, the [official MCP Registry](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/quickstart.mdx) needs a supported distribution such as an MCPB bundle or a published npm package and registry metadata. The multi-client ZIP is for plugin installs.
