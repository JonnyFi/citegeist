import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseBibtex } from "./bibtex.js";
import { bibtexWasmPath } from "./bibtex-wasm.js";

describe("bibtexWasmPath", () => {
  it("finds the binary in vendor/ next to the bundle and one level up, as in the packaged app", () => {
    // protects: BibTeX import in the packaged app, where the parser is bundled into out/main/chunks/
    // fails_when: only the parser package is asked, which the app does not ship in node_modules
    // no_claim: electron-vite really copying the binary to out/main/vendor is not exercised
    const vendored = "/app/out/main/vendor/bibtex_parser_bg.wasm";
    expect(bibtexWasmPath("file:///app/out/main/chunks/server.js", (p) => p === vendored)).toBe(
      vendored,
    );
    expect(bibtexWasmPath("file:///app/out/main/core.js", (p) => p === vendored)).toBe(vendored);
  });

  it("resolves the binary from the parser package in the repo", () => {
    // protects: tests, `cg` from source and the dev app, which have no vendor copy of the binary
    // fails_when: the parser package stops exporting bibtex_parser_bg.wasm
    const path = bibtexWasmPath(import.meta.url, () => false);
    expect(path.endsWith("bibtex_parser_bg.wasm")).toBe(true);
    expect(existsSync(path)).toBe(true);
  });
});

describe("parseBibtex", () => {
  it("reports parser diagnostics as text", () => {
    // protects: the problem list of an import, which shows these messages to the user
    // fails_when: the diagnostic object is stringified, which reads "[object Object]"
    const { items, errors } = parseBibtex("@book{knuth, title = {The {\\TeX}book}, year = 1984}");
    expect(items).toHaveLength(1);
    expect(errors).toEqual(["unhandled macro \\TeX"]);
  });
});
