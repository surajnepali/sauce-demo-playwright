
// Turns reports/results.json (Playwright JSON reporter) into a Markdown execution report.
// Usage: npm run summary   -> writes reports/EXECUTION_REPORT.md (and appends to $GITHUB_STEP_SUMMARY in CI)
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'node:fs';

import { relative, resolve } from 'node:path';
import { createRequire } from 'node:module';

const root = process.cwd();
const reportsDir = resolve(root, 'reports');
const input = resolve(reportsDir, 'results.json');
const markdownPath = resolve(reportsDir, 'EXECUTION_REPORT.md');
const manifestPath = resolve(reportsDir, 'evidence-manifest.json');

if (!existsSync(input)) {
  console.error('No reports/results.json found. Run the Playwright tests first.');
  process.exit(1);
}

const data = JSON.parse(readFileSync(input, 'utf8'));
const require = createRequire(import.meta.url);
const playwrightVersion = require('@playwright/test/package.json').version;

const testRows = [];
const evidenceFiles = new Set();
const runtimeByBrowser = new Map();

function decodeAttachment(attachment) {
  if (typeof attachment.body === 'string') {
    try {
      return Buffer.from(attachment.body, 'base64').toString('utf8');
    } catch {
      return '';
    }
  }

  if (attachment.path && existsSync(attachment.path)) {
    return readFileSync(attachment.path, 'utf8');
  }

  return '';
}

function walk(suite, inheritedFile = '') {
  const file = suite.file ?? inheritedFile;

  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const attempts = test.results ?? [];
      const lastAttempt = attempts.at(-1) ?? {};

      const attachments = attempts.flatMap(
        (attempt) => attempt.attachments ?? []
      );

      for (const attachment of attachments) {
        if (attachment.path) evidenceFiles.add(attachment.path);

        if (attachment.name === 'execution-metadata') {
          try {
            const metadata = JSON.parse(decodeAttachment(attachment));

            if (metadata.browser) {
              runtimeByBrowser.set(metadata.browser, metadata);
            }
          } catch {
            // Ignore malformed optional metadata.
          }
        }
      }

      testRows.push({
        file,
        title: spec.title,
        project: test.projectName ?? 'unknown',
        status: test.status ?? lastAttempt.status ?? 'unknown',
        retries: Math.max(0, attempts.length - 1),
        duration: attempts.reduce(
          (total, attempt) => total + (attempt.duration ?? 0),
          0
        ),
        error: (
          lastAttempt.error?.message ??
          lastAttempt.errors?.[0]?.message ??
          ''
        ).split('\n')[0],
        attachments: attachments.map(
          (attachment) => attachment.name
        ),
      });
    }
  }

  for (const child of suite.suites ?? []) {
    walk(child, file);
  }
}

for (const suite of data.suites ?? []) {
  walk(suite);
}

// Setup projects are infrastructure, not functional test cases.
const functionalTests = testRows.filter(
  (row) => !row.project.startsWith('setup-')
);

const count = (rows, status) =>
  rows.filter((row) => row.status === status).length;

const seconds = (milliseconds) =>
  `${(milliseconds / 1000).toFixed(1)}s`;

const percentage = (numerator, denominator) =>
  denominator
    ? `${((numerator / denominator) * 100).toFixed(1)}%`
    : 'n/a';

const escapeCell = (value) =>
  String(value ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ');

const projectNames = [
  ...new Set(functionalTests.map((row) => row.project)),
].sort();

const passed = count(functionalTests, 'expected');
const failed = count(functionalTests, 'unexpected');
const flaky = count(functionalTests, 'flaky');
const skipped = count(functionalTests, 'skipped');

const notRun =
  count(functionalTests, 'interrupted') +
  count(functionalTests, 'timedOut');

const executed = passed + failed + flaky;

const startedAt = data.stats?.startTime ?? null;

const finishedAt =
  startedAt && data.stats?.duration != null
    ? new Date(
      new Date(startedAt).getTime() + data.stats.duration
    ).toISOString()
    : null;

const environment =
  data.config?.metadata?.environment ??
  process.env.TEST_ENV ??
  'not recorded';

const baseUrl =
  data.config?.metadata?.baseUrl ??
  process.env.BASE_URL ??
  'not recorded';

const wallTime =
  data.stats?.duration ??
  functionalTests.reduce((sum, row) => sum + row.duration, 0);

let markdown = '# Test Execution Report\n\n';

markdown += `- **Execution started:** ${startedAt ?? 'not recorded'}\n`;
markdown += `- **Execution finished:** ${finishedAt ?? 'not recorded'}\n`;
markdown += `- **Environment:** ${environment}\n`;
markdown += `- **Target URL:** ${baseUrl}\n`;
markdown += `- **Playwright:** ${playwrightVersion}\n`;
markdown += `- **Node.js:** ${process.version}\n`;
markdown += `- **Operating system:** ${process.platform} (${process.arch})\n`;
markdown += `- **Configured workers:** ${data.config?.workers ?? 'not recorded'}\n`;
markdown += `- **Wall-clock duration:** ${seconds(wallTime)}\n`;
markdown += `- **Execution state:** ${executed > 0
    ? 'tests executed'
    : 'no functional tests executed (collection/list-only report)'
  }\n\n`;

markdown += '## Overall result\n\n';
markdown += '| Total | Passed | Failed | Flaky | Skipped | Not run | Pass rate* |\n';
markdown += '|---:|---:|---:|---:|---:|---:|---:|\n';

markdown += `| ${functionalTests.length} | ${passed} | ${failed} | ${flaky} | ${skipped} | ${notRun} | ${percentage(passed + flaky, executed)} |\n\n`;

markdown += '*Pass rate counts a flaky test as passed after retry; skipped tests are excluded. See the flaky column separately.*\n\n';

markdown += '## Results by browser\n\n';
markdown += '| Browser | Total | Passed | Failed | Flaky | Skipped | Duration | Browser version |\n';
markdown += '|---|---:|---:|---:|---:|---:|---:|---|\n';

for (const project of projectNames) {
  const rows = functionalTests.filter(
    (row) => row.project === project
  );

  const runtime = runtimeByBrowser.get(project);

  markdown += `| ${project} | ${rows.length} | ${count(rows, 'expected')} | ${count(rows, 'unexpected')} | ${count(rows, 'flaky')} | ${count(rows, 'skipped')} | ${seconds(rows.reduce((sum, row) => sum + row.duration, 0))} | ${runtime?.browserVersion ?? 'not captured'} |\n`;
}

markdown += '\n## Results by spec file\n\n';
markdown += '| Spec file | Total | Passed | Failed | Flaky | Skipped |\n';
markdown += '|---|---:|---:|---:|---:|---:|\n';

for (const file of [
  ...new Set(functionalTests.map((row) => row.file)),
].sort()) {
  const rows = functionalTests.filter(
    (row) => row.file === file
  );

  markdown += `| ${escapeCell(file)} | ${rows.length} | ${count(rows, 'expected')} | ${count(rows, 'unexpected')} | ${count(rows, 'flaky')} | ${count(rows, 'skipped')} |\n`;
}

const problemTests = functionalTests.filter((row) =>
  ['unexpected', 'flaky', 'interrupted', 'timedOut'].includes(row.status)
);

markdown += '\n## Failed, flaky, or interrupted tests\n\n';

if (executed === 0) {
  markdown += 'No functional tests were executed in this report. Pass/fail status cannot be assessed from a collection-only run.\n';
} else if (problemTests.length === 0) {
  markdown += 'No failed, flaky, or interrupted functional tests were recorded.\n';
} else {
  markdown += '| Status | Browser | Test | Error | Diagnostic attachments |\n';
  markdown += '|---|---|---|---|---|\n';

  for (const row of problemTests) {
    markdown += `| ${row.status} | ${escapeCell(row.project)} | ${escapeCell(`${row.file} > ${row.title}`)} | ${escapeCell(row.error).slice(0, 180)} | ${escapeCell(row.attachments.join(', ') || 'none')} |\n`;
  }
}

markdown += '\n## Slowest tests\n\n';
markdown += '| Duration (all attempts) | Browser | Test |\n';
markdown += '|---:|---|---|\n';

for (const row of (
  executed > 0
    ? [...functionalTests]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 10)
    : []
)) {
  markdown += `| ${seconds(row.duration)} | ${escapeCell(row.project)} | ${escapeCell(`${row.file} > ${row.title}`)} |\n`;
}

markdown += '\n## Execution evidence\n\n';
markdown += '- `reports/html/index.html` — interactive Playwright report.\n';
markdown += '- `reports/results.json` — machine-readable test results.\n';
markdown += '- `reports/junit.xml` — JUnit-compatible results for CI integrations.\n';
markdown += '- `reports/test-results/` — per-test output, including retained traces, screenshots, and videos for failures.\n';
markdown += '- `reports/evidence-manifest.json` — execution metadata and attachment inventory.\n';

markdown += '\nOpen the HTML report with `npm run report`. Open a trace with `npx playwright show-trace <trace.zip>`.\n';

mkdirSync(reportsDir, { recursive: true });
writeFileSync(markdownPath, markdown);

const manifest = {
  generatedAt: new Date().toISOString(),

  execution: {
    startedAt,
    finishedAt,
    environment,
    baseUrl,
    playwrightVersion,
    nodeVersion: process.version,
    platform: `${process.platform}-${process.arch}`,
    workers: data.config?.workers ?? null,
    durationMs: wallTime,
  },

  totals: {
    functional: functionalTests.length,
    executed,
    passed,
    failed,
    flaky,
    skipped,
    notRun,
  },

  browsers: Object.fromEntries(
    projectNames.map((project) => [
      project,
      {
        ...Object.fromEntries(
          ['expected', 'unexpected', 'flaky', 'skipped'].map(
            (status) => [
              status,
              count(
                functionalTests.filter(
                  (row) => row.project === project
                ),
                status
              ),
            ]
          )
        ),
        runtime: runtimeByBrowser.get(project) ?? null,
      },
    ])
  ),

  attachments: [...evidenceFiles]
    .map((file) => relative(root, resolve(file)))
    .sort(),

  reports: [
    'reports/html/index.html',
    'reports/results.json',
    'reports/junit.xml',
    'reports/EXECUTION_REPORT.md',
  ],
};

writeFileSync(
  manifestPath,
  `${JSON.stringify(manifest, null, 2)}\n`
);

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
}

console.log(markdown);
console.log(
  `Evidence manifest written to ${relative(root, manifestPath)}`
);