import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/worker.ts"],
  format: ["esm"],
  platform: "node",
  target: "node20",
  clean: true,
  // Bundle the workspace package (shipped as TS source); keep real npm deps external.
  noExternal: ["@subly/shared"],
});
