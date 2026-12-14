import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { initSync } from "@retorquere/bibtex-parser";

const WASM_FILE = "bibtex_parser_bg.wasm";

/**
 * Path of the WebAssembly binary of the BibTeX parser. In the packaged app the build copies it to
 * `out/main/vendor`, next to the CSL styles, and this module is bundled into `out/main/core.js` or
 * `out/main/chunks/*.js`. In the repo the binary resolves from the parser package.
 */
export function bibtexWasmPath(
  base: string = import.meta.url,
  exists: (path: string) => boolean = existsSync,
): string {
  const bundled = [`./vendor/${WASM_FILE}`, `../vendor/${WASM_FILE}`]
    .map((rel) => fileURLToPath(new URL(rel, base)))
    .find((path) => exists(path));
  if (bundled) return bundled;
  return createRequire(base).resolve(`@retorquere/bibtex-parser/${WASM_FILE}`);
}

let ready = false;

/** Compiles the parser once. `parse` of the package throws until this ran. */
export function ensureBibtexParser(): void {
  if (ready) return;
  initSync({ module: readFileSync(bibtexWasmPath()) });
  ready = true;
}
