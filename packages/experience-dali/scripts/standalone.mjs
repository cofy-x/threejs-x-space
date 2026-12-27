// Run with a destination outside the repository. Use the Portal's own build
// tools and React entry so this stays an optional export of the same scene.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
const destination = process.argv[2];
if (!destination) throw Error("Pass an output HTML path.");
const portal = fileURLToPath(new URL("../../../apps/portal/", import.meta.url));
const local = createRequire(join(portal, "package.json"));
const vite = dirname(local.resolve("vite/package.json"));
const { build } = await import(pathToFileURL(join(vite, "dist/node/index.js")));
const entry = join(portal, "src/dali-standalone.tsx");
const { output } = await build({
  configFile: false,
  root: portal,
  esbuild: { jsx: "automatic" },
  plugins: [
    {
      name: "standalone",
      resolveId(id) {
        if (id === entry) return id;
      },
      load(id) {
        if (id === entry)
          return `
          import { createRoot } from "react-dom/client";
          import { DaliExperience } from "@threejs-x-space/experience-dali";
          createRoot(document.getElementById("root")).render(<DaliExperience />);
        `;
      },
    },
  ],
  build: {
    write: false,
    target: "es2022",
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    rollupOptions: { input: entry, output: { inlineDynamicImports: true } },
  },
});
const script = output.find((asset) => asset.type === "chunk").code;
const styles = output.find((asset) => asset.fileName.endsWith(".css")).source;
if (output.length !== 2) throw Error("Unexpected external assets. Check the standalone output.");
const licenses = [
  join(portal, "../../LICENSE"),
  join(portal, "node_modules/react/LICENSE"),
  join(portal, "node_modules/react-dom/LICENSE"),
  join(dirname(local.resolve("react-dom/package.json")), "../scheduler/LICENSE"),
  fileURLToPath(new URL("../node_modules/three/LICENSE", import.meta.url)),
];
const credits = await Promise.all(licenses.map((file) => readFile(file, "utf8")));
credits.push(await readFile(fileURLToPath(new URL("../docs/landscape.md", import.meta.url)), "utf8"));
await writeFile(
  destination,
  `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Dali — The Lake Wind</title>
<style>:root{--font-mono:monospace;--font-serif:Georgia,serif}*{box-sizing:border-box}body{margin:0;background:#243847;font:16px system-ui,sans-serif}button,input{font:inherit}#root,.dali{width:100%;height:100vh;height:100dvh}
${styles}</style></head><body><div id="root"></div>
<script type="module">${script.replace(/<\/script/gi, "<\\/script")}</script>
<!--
${[...new Set(credits)].join("\n")}
--></body></html>`,
);
