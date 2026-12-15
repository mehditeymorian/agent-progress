import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig({
  build: { license: { fileName: "widget-licenses.md" } },
  plugins: [tailwind(), viteSingleFile()],
});
