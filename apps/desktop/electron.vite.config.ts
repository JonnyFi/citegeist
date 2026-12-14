import { execFileSync } from "node:child_process";
import { cpSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "electron-vite";

// Workspace packages export TypeScript source, so they are bundled (the CLI too: out/main/cg.js). Native modules (better-sqlite3,
// @parcel/watcher) and the other declared dependencies stay external and resolve from node_modules.
const bundled = ["@citegeist/core", "@citegeist/ops", "@citegeist/schema", "@citegeist/server"];

/** Short commit of the build for the About window; empty when git is not available. */
function buildCommit(): string {
  const fromCi = process.env.GITHUB_SHA?.slice(0, 7);
  if (fromCi) return fromCi;
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      cwd: import.meta.dirname,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

/**
 * @citegeist/cite reads its CSL styles and locales from `vendor/` next to its own module or one level
 * up (see vendorPath), because a shared chunk lands in out/main/chunks. The directory sits in out/main.
 * The WebAssembly binary of the BibTeX parser goes there too (see bibtexWasmPath): the parser is
 * bundled into the JavaScript, and its package is not in the node_modules of the app.
 */
const copyCslVendor = {
  name: "copy-csl-vendor",
  closeBundle() {
    const vendor = join(import.meta.dirname, "out/main/vendor");
    cpSync(join(import.meta.dirname, "../../packages/cite/src/vendor"), vendor, {
      recursive: true,
    });
    cpSync(
      join(
        import.meta.dirname,
        "../../packages/cite/node_modules/@retorquere/bibtex-parser/dist/bibtex_parser_bg.wasm",
      ),
      join(vendor, "bibtex_parser_bg.wasm"),
    );
  },
};

export default defineConfig({
  main: {
    plugins: [copyCslVendor],
    define: { __CITEGEIST_COMMIT__: JSON.stringify(buildCommit()) },
    build: {
      outDir: "out/main",
      externalizeDeps: { exclude: bundled },
      rollupOptions: {
        input: {
          index: "src/main/index.ts",
          core: "../../packages/server/src/core/entry.ts",
          // the `cg` command line; the launcher in Resources/bin runs it with the app binary
          cg: "../cli/src/bin.ts",
        },
      },
    },
  },
  preload: {
    build: {
      outDir: "out/preload",
      // The sandboxed preload must be CommonJS.
      rollupOptions: {
        input: { index: "src/preload/index.ts", "quick-insert": "src/quick-insert/preload.ts" },
        output: { format: "cjs", entryFileNames: "[name].cjs" },
      },
    },
  },
});
