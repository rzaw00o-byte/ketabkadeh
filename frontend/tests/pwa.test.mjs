import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const origin = "http://localhost";

function worker(network = async () => new Response("Online")) {
  const handlers = new Map();
  const added = [];
  const deleted = [];
  let claimed = false;
  let skipped = false;
  const self = {
    location: { origin },
    addEventListener: (name, handler) => handlers.set(name, handler),
    skipWaiting: async () => { skipped = true; },
    clients: { claim: async () => { claimed = true; } },
  };
  const caches = {
    open: async () => ({
      add: async (request) => { added.push(request); },
      match: async () => new Response("offline fallback"),
    }),
    keys: async () => ["ketabkadeh-offline-v0", "ketabkadeh-offline-v1", "unrelated"],
    delete: async (name) => { deleted.push(name); },
  };
  runInNewContext(source, { self, caches, URL, Request, Response, fetch: network });
  return {
    added, deleted, get claimed() { return claimed; }, get skipped() { return skipped; },
    lifetime(name) {
      let pending;
      handlers.get(name)({ waitUntil: (promise) => { pending = promise; } });
      return pending;
    },
    navigate(path, method = "GET", mode = "navigate") {
      let response;
      handlers.get("fetch")({
        request: { url: new URL(path, origin).href, method, mode },
        respondWith: (promise) => { response = promise; },
      });
      return response;
    },
  };
}

test("install caches only the static offline page without credentials", async () => {
  const sw = worker();
  await sw.lifetime("install");
  assert.equal(sw.added.length, 1);
  assert.equal(sw.added[0].url, `${origin}/offline.html`);
  assert.equal(sw.added[0].credentials, "omit");
  assert.equal(sw.skipped, true);
});

test("activation deletes only old project caches", async () => {
  const sw = worker();
  await sw.lifetime("activate");
  assert.deepEqual(sw.deleted, ["ketabkadeh-offline-v0"]);
  assert.equal(sw.claimed, true);
});

test("public navigation keeps network responses including HTTP errors", async () => {
  const sw = worker(async () => new Response("Not found", { status: 404 }));
  for (const path of ["/", "/search?q=x", "/book/test", "/author/test", "/publisher/test", "/category/a/b/"]) {
    assert.equal((await sw.navigate(path)).status, 404);
  }
  assert.equal(sw.added.length, 0);
});

test("offline public navigation returns a noncacheable 503 fallback", async () => {
  const sw = worker(async () => { throw new Error("offline"); });
  const response = await sw.navigate("/book/test");
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("X-Robots-Tag"), "noindex");
  assert.equal(await response.text(), "offline fallback");
});

test("private routes, API, downloads, assets, other origins and non-navigation are untouched", () => {
  const sw = worker();
  for (const path of ["/cart", "/account/orders", "/account/checkout", "/login", "/register", "/admin/", "/api/v1/books/", "/media/files/test.pdf", "/_next/static/test.js", "/book/test/download", "https://example.test/book/test"]) {
    assert.equal(sw.navigate(path), undefined, path);
  }
  assert.equal(sw.navigate("/search", "POST"), undefined);
  assert.equal(sw.navigate("/book/test", "GET", "cors"), undefined);
});
