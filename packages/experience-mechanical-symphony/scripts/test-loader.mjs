import { extname } from "node:path";
import { readFile } from "node:fs/promises";
import ts from "typescript";

export function resolve(specifier,context,next) {
  if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts") && !extname(specifier)) {
    return next(specifier+".ts",context);
  }
  return next(specifier,context);
}

export async function load(url,context,next) {
  if (!url.startsWith("file:") || !url.endsWith(".ts")) return next(url,context);
  const input = await readFile(new URL(url),"utf8");
  const { outputText } = ts.transpileModule(input, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return { format: "module", source: outputText, shortCircuit: true };
}
