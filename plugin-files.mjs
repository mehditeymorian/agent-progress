// Each client can install just its selected subdirectory.
export const plugin = "plugins/agent-progress";
export const shared = [
  "LICENSE",
  "THIRD_PARTY_NOTICES.txt",
  "index.html",
  "server.mjs",
  "skills/agent-progress/SKILL.md",
];

export const packages = {
  codex: { dir: plugin, manifest: "plugin.json", config: "mcp.json" },
  grok: {
    dir: "plugins/grok-build",
    manifest: ".cursor-plugin/plugin.json",
    config: "mcp.json",
  },
  antigravity: {
    dir: "plugins/antigravity",
    manifest: "plugin.json",
    config: "mcp_config.json",
    assets: ["logo.svg"],
  },
  vscode: { dir: "plugins/vscode", manifest: "plugin.json", config: "mcp.json" },
};

export function filesFor({ manifest, config, assets = [] }) {
  return [manifest, config, "README.md", ...assets, ...shared];
}

export const releaseFiles = [
  ".cursor-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
  ".github/plugin/marketplace.json",
  ...Object.values(packages).flatMap((pkg) =>
    filesFor(pkg).map((name) => pkg.dir + "/" + name),
  ),
  "plugin-files.mjs",
  "install.mjs",
  "README.md",
  "docs/installation.md",
  "docs/development.md",
  "docs/distribution.md",
  "docs/images/card-light.png",
  "docs/images/card-dark.png",
  "docs/images/chat-light.png",
  "docs/images/chat-dark.png",
  "LICENSE",
];
