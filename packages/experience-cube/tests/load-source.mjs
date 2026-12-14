import { readFileSync } from "node:fs";
import ts from "typescript";

// Use the workspace compiler on Node 20 as well as versions with type stripping.
// Data URLs have no base path, so resolve the small ES module graph up front.
function compile(url) {
  const { outputText } = ts.transpileModule(readFileSync(url, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
    },
  });
  const source = outputText.replace(/from "([^"]+)"/g, (_, specifier) => {
    const resolved = specifier.startsWith(".")
      ? compile(new URL(`${specifier}.ts`, url))
      : import.meta.resolve(specifier);
    return `from "${resolved}"`;
  });
  return `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
}

export const loadSource = (name) => import(compile(new URL(`../src/${name}.ts`, import.meta.url)));
