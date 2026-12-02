import {
    existsSync,
    readFileSync,
    statSync,
} from 'node:fs';

import { resolve } from 'node:path';

const requiredFiles = [
    'reports/html/index.html',
    'reports/results.json',
    'reports/junit.xml',
    'reports/EXECUTION_REPORT.md',
    'reports/evidence-manifest.json',
];

const missing = requiredFiles.filter(
    (file) =>
        !existsSync(resolve(file)) ||
        statSync(resolve(file)).size === 0
);

if (missing.length) {
    console.error(
        'Execution evidence is incomplete. Missing or empty files:'
    );

    for (const file of missing) {
        console.error(` - ${file}`);
    }

    process.exit(1);
}

const results = JSON.parse(
    readFileSync('reports/results.json', 'utf8')
);

const manifest = JSON.parse(
    readFileSync('reports/evidence-manifest.json', 'utf8')
);

const totals = manifest.totals;

const counted =
    totals.passed +
    totals.failed +
    totals.flaky +
    totals.skipped +
    totals.notRun;

if (counted !== totals.functional) {
    console.error(
        `Result mismatch: manifest totals add up to ${counted}, expected ${totals.functional}.`
    );

    process.exit(1);
}

if (!results.stats?.startTime || !results.config?.version) {
    console.error(
        'The JSON report is missing its execution start time or Playwright version.'
    );

    process.exit(1);
}

if (totals.functional < 1) {
    console.error('No functional test results were found.');
    process.exit(1);
}

if (totals.executed < 1) {
    console.error(
        'Only test collection/listing results were found. Run the tests before treating this as execution evidence.'
    );

    process.exit(1);
}

const missingFailureContext = [];

function inspectSuite(suite) {
    for (const spec of suite.specs ?? []) {
        for (const test of spec.tests ?? []) {
            if (['unexpected', 'flaky'].includes(test.status)) {
                const attachments = (test.results ?? []).flatMap(
                    (attempt) => attempt.attachments ?? []
                );

                if (
                    !attachments.some(
                        (attachment) =>
                            attachment.name === 'failure-context'
                    )
                ) {
                    missingFailureContext.push(
                        `${test.projectName ?? 'unknown'}: ${spec.title}`
                    );
                }
            }
        }
    }

    for (const child of suite.suites ?? []) {
        inspectSuite(child);
    }
}

for (const suite of results.suites ?? []) {
    inspectSuite(suite);
}

if (missingFailureContext.length) {
    console.error(
        'Failed/flaky tests are missing the failure-context attachment:'
    );

    for (const test of missingFailureContext) {
        console.error(` - ${test}`);
    }

    process.exit(1);
}

console.log('Execution evidence verification passed.');

console.log(
    `Functional tests: ${totals.functional}; passed: ${totals.passed}; failed: ${totals.failed}; flaky: ${totals.flaky}; skipped: ${totals.skipped}.`
);

console.log(
    'HTML, JSON, JUnit, Markdown summary and evidence manifest are present.'
);