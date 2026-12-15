import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";

export const root = fileURLToPath(new URL("..",import.meta.url));
export const server = process.env.OPUS_ORIGIN || "http://127.0.0.1:5177";

const site = (process.env.OPUS_SITE ?? "http://127.0.0.1:4177/threejs-x-space").replace(/\/$/,"");
export const file = process.env.OPUS_HTML;
export const exhibition = file ? pathToFileURL(resolve(file)).href+"#/" : site+"/experiences/mechanical-symphony";

export async function offline(page, errors) {
  if (!file) return;
  await page.context().setOffline(true);
  page.on("request",r=>{
    const address = r.url();
    if (!/^(data:|blob:)/.test(address) && address.split("#")[0]!==exhibition.split("#")[0]) {
      errors.push("Unexpected dependency "+address);
    }
  });
  // The local player consumes each GLB element once, as its URL is needed.
  // Observe that removal without changing the loader or the WebGL context.
  await page.addInitScript(()=>{
    window.unpackedModels = [];
    new MutationObserver(records=>{
      for (const {removedNodes} of records) for (const node of removedNodes) {
        if (node.dataset?.type==="model/gltf-binary") {
          window.unpackedModels.push({ file:node.id.split("/").at(-1),start:performance.now() });
        }
      }
    }).observe(document,{subtree:true,childList:true});
  });
}

export async function launch() {
  const desktop = process.env.OPUS_GL === "mesa";
  return chromium.launch({
    headless: !desktop,
    args: [
      "--disable-dev-shm-usage", "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
      "--enable-unsafe-swiftshader",
      ...(desktop ? ["--use-gl=angle", "--use-angle=gl", "--ignore-gpu-blocklist", "--enable-webgl"] : []),
    ],
  });
}

export async function review(browser, piece, { width = 1280, height = 720, quality = "high" } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", error => console.error(piece,error));
  page.on("console", message => {
    if (message.type() === "error") console.error(piece,message.text().slice(0,1200));
  });
  // An unrelated edit in the workshop must not reload a film mid-exposure.
  await page.routeWebSocket(/.*/,()=>{});
  const route = resolve(root, "scripts/review.html").replaceAll("\\","/");
  const address = new URL("/@fs/"+route.replace(/^\//,""),server);
  address.search = new URLSearchParams({ piece, quality });
  await page.goto(address.href);
  await page.waitForFunction(()=>window.review || document.querySelector("output")?.textContent !== "Focusing…",null,{ timeout: 90000 });
  if (!await page.evaluate(()=>!!window.review)) throw Error(await page.locator("body").innerText());
  return page;
}
