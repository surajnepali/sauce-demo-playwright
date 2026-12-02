
// Turns reports/results.json (Playwright JSON reporter) into a Markdown execution report.
// Usage: npm run summary   -> writes reports/EXECUTION_REPORT.md (and appends to $GITHUB_STEP_SUMMARY in CI)
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';

const input = 'reports/results.json';
if (!existsSync(input)) {
  console.error(`No ${input} found. Run the tests first: npm test`);
  process.exit(1);
}

const data = JSON.parse(readFileSync(input, 'utf8'));
const rows = [];

(function walk(suite, file) {
  const f = suite.file ?? file;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      const last = t.results.at(-1) ?? {};
      rows.push({
        file: f, title: spec.title, project: t.projectName, status: t.status,
        retries: Math.max(0, t.results.length - 1), duration: t.results.reduce((s, r) => s + (r.duration ?? 0), 0),
        error: last.error?.message?.split('\n')[0] ?? '',
      });
    }
  }
  for (const child of suite.suites ?? []) walk(child, f);
})({ suites: data.suites }, undefined);

// Setup projects are named setup-chromium/setup-firefox/setup-webkit.
// Exclude them from functional test totals and browser pass-rate metrics.
const real = rows.filter((r) => !r.project?.startsWith('setup-'));
const count = (list, s) => list.filter((r) => r.status === s).length;
const pct = (n, d) => (d ? ((n / d) * 100).toFixed(1) : '0.0');
const secs = (ms) => (ms / 1000).toFixed(1) + 's';

const passed = count(real, 'expected'), failed = count(real, 'unexpected'), flaky = count(real, 'flaky'), skipped = count(real, 'skipped');
const executed = real.length - skipped;
const projects = [...new Set(real.map((r) => r.project))];

let md = `# Test Execution Report\n\n`;
md += `- **Generated:** ${new Date().toISOString()}\n`;
md += `- **Environment:** ${data.config?.metadata?.environment ?? 'n/a'}\n`;
md += `- **Target:** ${data.config?.metadata?.baseUrl ?? process.env.BASE_URL ?? 'n/a'}\n`;
md += `- **Playwright:** ${data.config?.version ?? 'n/a'}  |  **Workers:** ${data.config?.workers ?? 'n/a'}  |  **Wall time:** ${secs(data.stats?.duration ?? 0)}\n\n`;
md += `## Summary\n\n| Total | Passed | Failed | Flaky | Skipped | Pass rate |\n|---|---|---|---|---|---|\n`;
md += `| ${real.length} | ${passed} | ${failed} | ${flaky} | ${skipped} | ${pct(passed + flaky, executed)}% |\n\n`;

md += `## By browser\n\n| Browser | Total | Passed | Failed | Flaky | Duration |\n|---|---|---|---|---|---|\n`;
for (const p of projects) {
  const list = real.filter((r) => r.project === p);
  md += `| ${p} | ${list.length} | ${count(list, 'expected')} | ${count(list, 'unexpected')} | ${count(list, 'flaky')} | ${secs(list.reduce((s, r) => s + r.duration, 0))} |\n`;
}

md += `\n## By spec file\n\n| Spec | Total | Passed | Failed |\n|---|---|---|---|\n`;
for (const file of [...new Set(real.map((r) => r.file))].sort()) {
  const list = real.filter((r) => r.file === file);
  md += `| ${file} | ${list.length} | ${count(list, 'expected') + count(list, 'flaky')} | ${count(list, 'unexpected')} |\n`;
}

const bad = real.filter((r) => r.status === 'unexpected' || r.status === 'flaky');
md += `\n## Failures and flaky tests\n\n`;
if (!bad.length) md += `None.\n`;
else {
  md += `| Status | Browser | Test | First error line |\n|---|---|---|---|\n`;
  for (const r of bad) md += `| ${r.status} | ${r.project} | ${r.file} > ${r.title} | ${r.error.replace(/\|/g, '\\|').slice(0, 160)} |\n`;
}

const slow = [...real].sort((a, b) => b.duration - a.duration).slice(0, 5);
md += `\n## Slowest tests\n\n| Duration | Browser | Test |\n|---|---|---|\n`;
for (const r of slow) md += `| ${secs(r.duration)} | ${r.project} | ${r.title} |\n`;

md += `\nFull interactive report: \`npm run report\` (reports/html).\n`;

writeFileSync('reports/EXECUTION_REPORT.md', md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(md);
