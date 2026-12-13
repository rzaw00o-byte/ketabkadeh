import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { parseTheme, themeBootstrap, THEME_KEY } from "../lib/theme.ts";

test("only supported theme preferences are accepted", () => {
  for (const value of ["light", "dark"]) assert.equal(parseTheme(value), value);
  for (const value of [null, "system", "other", undefined, 0]) {
    assert.equal(parseTheme(value), "system");
  }
});

function boot(value, blocked = false) {
  const attributes = {};
  runInNewContext(themeBootstrap, {
    localStorage: {
      getItem(key) {
        assert.equal(key, THEME_KEY);
        if (blocked) throw new Error("storage disabled");
        return value;
      },
    },
    document: { documentElement: { setAttribute(key, value) { attributes[key] = value; } } },
  });
  return attributes;
}

test("saved light and dark themes are applied before hydration", () => {
  assert.deepEqual(boot("light"), { "data-theme": "light" });
  assert.deepEqual(boot("dark"), { "data-theme": "dark" });
});

test("missing, invalid or blocked storage leaves system CSS in control", () => {
  for (const value of [null, "system", "unexpected"]) assert.deepEqual(boot(value), {});
  assert.deepEqual(boot("dark", true), {});
});
