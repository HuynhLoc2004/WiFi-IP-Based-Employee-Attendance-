import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

test("workspace scaffold exposes required application and package folders", () => {
  for (const path of ["apps/api/src", "apps/web/src", "packages/domain/src", "packages/contracts/src"]) {
    assert.equal(existsSync(path), true, `${path} should exist`);
  }
});

test("root package scripts provide test, typecheck, and build entry points", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));

  assert.equal(pkg.private, true);
  assert.deepEqual(pkg.workspaces, ["apps/*", "packages/*"]);
  assert.equal(typeof pkg.scripts.test, "string");
  assert.equal(typeof pkg.scripts.typecheck, "string");
  assert.equal(typeof pkg.scripts.build, "string");
});
