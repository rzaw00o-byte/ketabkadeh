import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const out = "docs/lighthouse";
mkdirSync(out, { recursive: true });
const base = process.env.LH_BASE ?? "http://localhost";
const res = await fetch(base + "/api/v1/books/?page_size=1");
const slug = (await res.json()).results?.[0]?.slug ?? "";
const flags = '--chrome-flags="--headless=new --no-sandbox --disable-gpu"';
const runs = [
  ["home-mobile", base + "/", []],
  ["home-desktop", base + "/", ["--preset=desktop"]],
  ["search-mobile", base + "/search", []],
  ["search-desktop", base + "/search", ["--preset=desktop"]],
  ...(slug
    ? [
        ["book-mobile", base + "/book/" + slug, []],
        ["book-desktop", base + "/book/" + slug, ["--preset=desktop"]],
      ]
    : []),
];
const rows = [];
for (const [tag, url, extra] of runs) {
  const r = spawnSync(
    "npx",
    ["--yes", "lighthouse", url, "--quiet", "--output=json", "--output=html", "--output-path=" + out + "/" + tag, flags, ...extra],
    { shell: true, stdio: "inherit" }
  );
  if (r.status !== 0) {
    console.error("failed", tag);
    continue;
  }
  const j = JSON.parse(readFileSync(out + "/" + tag + ".report.json", "utf8"));
  const c = j.categories;
  rows.push([tag, c.performance?.score, c.seo?.score, c.accessibility?.score, c["best-practices"]?.score]);
}
let md = "# Lighthouse summary\n\n| run | perf | seo | a11y | bp |\n|---|---|---|---|---|\n";
for (const r of rows) md += "| " + r[0] + " | " + r.slice(1).map((x) => (x == null ? "-" : Math.round(x * 100))).join(" | ") + " |\n";
writeFileSync(out + "/summary.md", md);
console.log(md);