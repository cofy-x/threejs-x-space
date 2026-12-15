import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { EXPERIENCES } from "./src/experiences";

// Pages resolves extensionless requests to matching .html files. Emit the
// final shell for each live route so direct visits also receive HTTP 200.
const experiencePages: Plugin = {
  name: "experience-pages",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const index = bundle["index.html"];
    if (index?.type !== "asset") this.error("Missing Portal index.html");
    this.emitFile({ type: "asset", fileName: "experiences/turbofan.html", source: index.source });
    for (const { path, status } of EXPERIENCES) {
      if (status !== "live") continue;
      this.emitFile({ type: "asset", fileName: path.slice(1) + ".html", source: index.source });
    }
  },
};

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/threejs-x-space/" : "/",
  plugins: [react(), experiencePages],
}));
