import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const base = "http://localhost";
const out = "/audit";
mkdirSync(out, { recursive: true });

const res = await fetch(base + "/api/v1/books/?page_size=1");
const data = await res.json();
const slug = data.results?.[0]?.slug ?? "";
const urls = [
  ["home", base + "/"],
  ["search", base + "/search"],
  ...(slug ? [["book", base + "/book/" + slug]] : []),
];

const rows = [];
for (const [name, url] of urls) {
  for (const preset of ["mobile", "desktop"]) {
    const tag = name + "-" + preset;
    execFileSync(
      "lighthouse",
      [
        url,
        "--quiet",
        "--output=html",
        "--output=json",
        "--output-path=" + out + "/" + tag,
        "--chrome-flags=--no-sandbox --headless=new --disable-gpu --disable-dev-shm-usage",
        ...(preset === "desktop" ? ["--preset=desktop"] : []),
      ],
      { stdio: "inherit" }
    );
    const j = JSON.parse(readFileSync(out + "/" + tag + ".report.json", "utf8"));
    const c = j.categories;
    rows.push([
      tag,
      c.performance.score * 100,
      c.seo.score * 100,
      c.accessibility.score * 100,
      c["best-practices"].score * 100,
    ]);
  }
}
let md = "# Lighthouse summary\n\n| run | perf | seo | a11y | bp |\n|---|---|---|---|---|\n";
for (const r of rows) md += "| " + r[0] + " | " + r.slice(1).map((x) => Math.round(x)).join(" | ") + " |\n";
writeFileSync(out + "/summary.md", md);
console.log(md);