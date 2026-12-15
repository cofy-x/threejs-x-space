import { register } from "node:module";

// Exercise the same extensionless TypeScript module graph used by Vite.
register("./test-loader.mjs",import.meta.url);
