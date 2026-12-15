// Both clients use the same bundle. Only the host-specific manifests differ.
export const plugin = "plugins/agent-progress";
const shared = [
  "LICENSE",
  "THIRD_PARTY_NOTICES.txt",
  "index.html",
  "server.mjs",
  "skills/agent-progress/SKILL.md",
].map((name) => plugin + "/" + name);
export const grokFiles = [".cursor-plugin/plugin.json", "mcp.json", ...shared];
export const releaseFiles = [
  ...grokFiles,
  ".agents/plugins/marketplace.json",
  plugin + "/plugin.json",
  plugin + "/mcp.json",
  "plugin-files.mjs",
  "install.mjs",
  "README.md",
  "docs/images/chat-light.png",
  "docs/images/chat-dark.png",
  "LICENSE",
];
