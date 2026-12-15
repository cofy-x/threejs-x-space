import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The local edition has no server. The regular Portal build keeps its own
// router, chunk boundaries, asset URLs and lazy network requests.
const destination = process.argv[2];
if (!destination || !destination.endsWith(".html")) throw Error("Supply an output HTML file outside the repository.");
const portal = fileURLToPath(new URL("../../../apps/portal/",import.meta.url));
const require = createRequire(resolve(portal,"package.json"));
const { build } = await import(require.resolve("vite"));
const entry = resolve(portal,"src/opus-local.mjs").replaceAll("\\","/");
const bootstrap = [
  'import { createElement as h } from "react";',
  'import { createRoot } from "react-dom/client";',
  'import { HashRouter } from "react-router-dom";',
  'import { MechanicalSymphonyExperience } from "@threejs-x-space/experience-mechanical-symphony";',
  'createRoot(document.querySelector("#root")).render(h(HashRouter,null,h(MechanicalSymphonyExperience)));',
].join("\n");
const result = await build({
  configFile:false,root:portal,publicDir:false,logLevel:"error",
  plugins:[{
    name:"opus-local",
    resolveId(id) { if (id===entry) return entry; },
    load(id) { if (id===entry) return bootstrap; },
  }],
  esbuild:{jsx:"automatic"},
  build:{
    write:false,cssCodeSplit:false,modulePreload:false,
    assetsInlineLimit:filename=>extname(filename)===".woff2",
    rollupOptions:{input:entry,output:{inlineDynamicImports:true}},
  },
  experimental:{
    renderBuiltUrl(name,{ hostType }) {
      assert.equal(hostType,"js");
      return { runtime:"opusFile("+JSON.stringify(name)+")" };
    },
  },
});
const code = result.output.filter(output=>output.type==="chunk");
assert.equal(code.length,1);
// Vite can finish reading independent files in any order. Keep identical
// projects byte-for-byte reproducible, even when built in other folders.
const assets = result.output.filter(output=>output.type==="asset")
  .sort((a,b)=>a.fileName<b.fileName?-1:a.fileName>b.fileName?1:0);
const styles = assets.filter(a=>a.fileName.endsWith(".css"));
assert.equal(styles.length,1);
assert.equal(assets.filter(a=>a.fileName.endsWith(".glb")).length,6);
// Check the actual module graph, including transitive dependencies.
const modules = new Map();
const notices = await readFile(new URL("../src/assets/NOTICES.txt",import.meta.url),"utf8");
for (const id of Object.keys(code[0].modules)) {
  const name = id.replaceAll("\\","/").replace(/^\0/,"");
  const marker = "/node_modules/";
  const offset = name.lastIndexOf(marker);
  if (offset<0) continue;
  const file = name.slice(offset+marker.length);
  const moduleName = file.split("/").slice(0,file.startsWith("@") ? 2 : 1).join("/");
  modules.set(moduleName,name.slice(0,offset+marker.length)+moduleName);
}
for (const [name,path] of modules) {
  const license = (await readdir(path)).find(f=>/^license(\.md|\.txt)?$/i.test(f));
  if (license) {
    const text = (await readFile(resolve(path,license),"utf8")).replaceAll("\r","").trim();
    assert.ok(notices.includes(text),"Review the license for "+name);
  } else {
    // The R3F package omits the license file. ASSETS.md links to its source.
    assert.equal(name,"@react-three/fiber","Check the license for "+name);
    assert.ok(notices.includes("React Three Fiber"));
  }
}
console.log("Bundled",Array.from(modules.keys()).sort().join(", "));
const formats = {
  ".webp":"image/webp",".txt":"text/plain;charset=utf-8",".glb":"model/gltf-binary",
  ".hdr":"application/octet-stream",".bin":"application/octet-stream",
};
const files = [];
for (const { fileName,source } of assets) {
  const type = extname(fileName);
  if (type===".css") continue;
  assert.ok(formats[type] && /^assets\/[\w.-]+$/.test(fileName),fileName);
  const data = Buffer.from(source);
  files.push('<script type="application/x-opus" id="'+fileName+'" data-type="'+formats[type]+'">'+data.toString("base64")+'</script>');
}

// The page starts with compressed file bytes in inert elements. A first use
// converts that file into a local Blob. Keep URLs stable for the life of the
// document and drop their base64 source at once. The normal study loader
// still releases decoded meshes, textures and GPU targets on study changes.
const reader = String.raw`
const localFiles = new Map();
function opusFile(name) {
  if (localFiles.has(name)) return localFiles.get(name);
  const element = document.getElementById(name);
  if (!element) throw Error("Missing embedded file "+name);
  const data = element.textContent;
  let bytes;
  if (Uint8Array.fromBase64) bytes=Uint8Array.fromBase64(data);
  else {
    const raw = atob(data);
    bytes = new Uint8Array(raw.length);
    for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  }
  const url = URL.createObjectURL(new Blob([bytes],{type:element.dataset.type}));
  element.remove();
  localFiles.set(name,url);
  return url;
}
`;
const layout = `
* { box-sizing:border-box }
html,body,#root { width:100%;min-width:320px;height:100%;margin:0 }
body { color-scheme:dark;overflow:hidden;background:#070b0e;color:#f8f5ec }
.opus .op-back { visibility:hidden }
.opus a.op-text[href="#/"] { display:none }
`;
const doc = [
  '<!doctype html><html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
  '<meta name="theme-color" content="#070b0e"><title>OPUS — Mechanical Symphony</title>',
  '<style>',layout,String(styles[0].source),'</style></head><body>',
  '<div id="root"><noscript>Enable JavaScript to visit OPUS.</noscript></div>',
  ...files,'<script type="module">',reader,code[0].code.replace(/<\/script/gi,"<\\/script"),'</script></body></html>',
].join("\n");
await mkdir(dirname(resolve(destination)),{recursive:true});
await writeFile(destination,doc,{flag:"wx"});
console.log("OPUS",files.length,"embedded files,",Buffer.byteLength(doc),"bytes");
