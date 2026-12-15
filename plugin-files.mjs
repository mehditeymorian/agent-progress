// Marketplace clients can install just the selected subdirectory.
export const plugin = "plugins/agent-progress";
export const grokPlugin = "plugins/grok-build";
export const shared = [
  "LICENSE",
  "THIRD_PARTY_NOTICES.txt",
  "index.html",
  "server.mjs",
  "skills/agent-progress/SKILL.md",
];
export const grokFiles = [".cursor-plugin/plugin.json", "mcp.json", ...shared];
export const releaseFiles = [
  ".cursor-plugin/marketplace.json",
  ...grokFiles.map((name) => grokPlugin + "/" + name),
  ".agents/plugins/marketplace.json",
  ...["plugin.json", "mcp.json", ...shared].map((name) => plugin + "/" + name),
  "plugin-files.mjs",
  "install.mjs",
  "README.md",
  "docs/images/card-light.png",
  "docs/images/card-dark.png",
  "docs/images/chat-light.png",
  "docs/images/chat-dark.png",
  "LICENSE",
];
