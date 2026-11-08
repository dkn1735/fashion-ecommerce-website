import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

/*
 * Every admin entry point must check the admin role itself. Layouts don't
 * re-run on client navigation and Server Actions bypass them, so a page,
 * route handler or action without its own `requireAdmin()` is open to any
 * signed-in (or signed-out) visitor who knows the URL or action id.
 */

const SRC = fileURLToPath(new URL("..", import.meta.url));
const ADMIN_DIRS = [join(SRC, "app", "(admin)"), join(SRC, "lib", "admin")];

function listFiles(dir: string): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".test.ts")
      ? [path]
      : [];
  });
}

const files = ADMIN_DIRS.flatMap(listFiles).map((path) => ({
  path,
  name: relative(SRC, path).replaceAll("\\", "/"),
  source: readFileSync(path, "utf8"),
}));

const ENTRY_FILE = /\/(page|layout|route)\.tsx?$/;
const isServerActionFile = (source: string) =>
  /^\s*(\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*["']use server["']/.test(source);

/** The text of each exported function, up to the next top-level export. */
function exportedFunctions(source: string) {
  const starts = [...source.matchAll(/^export\s+/gm)].map((m) => m.index);
  return starts.map((start, i) => source.slice(start, starts[i + 1]));
}

describe("admin route protection", () => {
  test("finds the admin routes (guards against scanning the wrong folder)", () => {
    const pages = files.filter((file) => file.name.endsWith("/page.tsx"));
    assert.ok(pages.length >= 5, `found only ${pages.length} admin pages`);
  });

  test("every admin page, layout and route handler calls requireAdmin()", () => {
    const unguarded = files
      .filter((file) => ENTRY_FILE.test(file.name))
      .filter((file) => !/await requireAdmin\(\)/.test(file.source))
      .map((file) => file.name);
    assert.deepEqual(unguarded, []);
  });

  test("every exported Server Action calls requireAdmin()", () => {
    const unguarded = files
      .filter((file) => isServerActionFile(file.source))
      .flatMap((file) =>
        exportedFunctions(file.source)
          .filter((fn) => !/^export\s+type\b/.test(fn))
          .filter((fn) => !/await requireAdmin\(\)/.test(fn))
          .map((fn) => `${file.name}: ${fn.split("\n")[0]}`),
      );
    assert.deepEqual(unguarded, []);
  });

  test("every exported function in a server-only admin module calls requireAdmin()", () => {
    const unguarded = files
      .filter((file) => file.name.startsWith("lib/admin/"))
      .filter((file) => /^import "server-only";/m.test(file.source))
      .flatMap((file) =>
        exportedFunctions(file.source)
          .filter((fn) => /^export\s+(async\s+)?function\b/.test(fn))
          .filter((fn) => !/await requireAdmin\(\)/.test(fn))
          .map((fn) => `${file.name}: ${fn.split("\n")[0]}`),
      );
    assert.deepEqual(unguarded, []);
  });

  test("no inline Server Actions (keep them in checked actions files)", () => {
    const inline = files
      .filter((file) => !isServerActionFile(file.source))
      .filter((file) => /["']use server["']/.test(file.source))
      .map((file) => file.name);
    assert.deepEqual(inline, []);
  });
});
