
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const base = (
  process.env.AUDIT_BASE_URL || "http://web-prod:3001"
).replace(/\/+$/, "");

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const out = "/audit/runs/" + stamp;

const res = await fetch(base + "/api/v1/books/?page_size=1", {
  signal: AbortSignal.timeout(15000),
});

if (!res.ok) {
  throw new Error(`Catalog API returned HTTP ${res.status}`);
}

const data = await res.json();

const slug =
  process.env.AUDIT_BOOK_SLUG || data.results?.[0]?.slug;

if (!slug) {
  throw new Error("No book available for Lighthouse audit.");
}

mkdirSync(out, { recursive: true });

const urls = [
  ["home", base + "/"],
  ["search", base + "/search"],
  ["book", base + "/book/" + encodeURIComponent(slug)],
];

const rows = [];

function score(category) {
  return typeof category?.score === "number"
    ? Math.round(category.score * 100)
    : "N/A";
}

for (const [name, url] of urls) {
  for (const preset of ["mobile", "desktop"]) {
    const tag = name + "-" + preset;

    console.log(`\nRunning ${tag}: ${url}`);

    execFileSync(
      "lighthouse",
      [
        url,
        "--no-enable-error-reporting",
        "--output=html",
        "--output=json",
        "--output-path=" + out + "/" + tag,
        "--chrome-flags=--no-sandbox --headless=new --disable-gpu --disable-dev-shm-usage",
        ...(preset === "desktop" ? ["--preset=desktop"] : []),
      ],
      { stdio: "inherit" }
    );

    const report = JSON.parse(
      readFileSync(out + "/" + tag + ".report.json", "utf8")
    );

    const c = report.categories;

    const warnings = (report.runWarnings || [])
      .map((warning) => String(warning).replace(/\|/g, "\\|"))
      .join("; ");

    rows.push([
      tag,
      score(c.performance),
      score(c.seo),
      score(c.accessibility),
      score(c["best-practices"]),
      warnings || "None",
    ]);
  }
}

let md = "# Lighthouse summary\n\n";

md += `Date: ${new Date().toISOString()}\n\n`;
md += `Base URL: ${base}\n\n`;
md += `Book slug: ${slug}\n\n`;

md += "| Run | Performance | SEO | Accessibility | Best Practices | Warnings |\n";
md += "|---|---|---|---|---|---|\n";

for (const row of rows) {
  md += "| " + row.join(" | ") + " |\n";
}

writeFileSync(out + "/summary.md", md);

console.log(md);
console.log("Reports saved to:", out);
