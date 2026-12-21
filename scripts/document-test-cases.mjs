import { readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
const report = JSON.parse(readFileSync(process.argv[2] ?? '.vercel/submission-tests.json', 'utf8'));
const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const lines = ['# Automated test case inventory', '',
  `Generated from an executed Vitest JSON report on ${date} (Asia/Calcutta).`,
  `Ordinary run: **${report.numPassedTests} passed, ${report.numPendingTests} skipped, ${report.numTotalTests} total**, ${report.testResults.length} files.`, '',
  'This lists every reported assertion, including parameterised cases. PASS is an',
  'ordinary-run result, not proof of live provider or database behavior. The explicit',
  'production rollback preflight passed separately during storage activation; its',
  'ordinary-run skip is still shown. Never give production to TEST_DATABASE_URL.', '',
  'Regenerate after executing:', '', '```sh',
  'npm test -- --reporter=json --outputFile=.vercel/submission-tests.json',
  'node scripts/document-test-cases.mjs', '```', '',
  'Suite-level coverage and operational limitations: [TESTS.md](../TESTS.md).', ''];
for (const file of [...report.testResults].sort((a, b) => a.name.localeCompare(b.name))) {
  const name = relative(process.cwd(), file.name).replaceAll('\\', '/');
  if (!name.startsWith('tests/')) throw new Error('Unexpected report path');
  lines.push(`## ${name}`, '', `[Source](../${name})`, '', '```sh', `npm test -- ${name}`, '```', '');
  for (const test of file.assertionResults) {
    const status = test.status === 'passed' ? 'PASS' : test.status === 'pending' || test.status === 'skipped' ? 'SKIP' : test.status.toUpperCase();
    const title = test.fullName.replace(/[\r\n]+/g, ' ').replaceAll('`', "'");
    lines.push(`- **${status}** — \`${title}\``);
  }
  lines.push('');
}
writeFileSync('docs/TEST_CASES.md', lines.join('\n'));
console.log(JSON.stringify({ generated: 'docs/TEST_CASES.md', files: report.testResults.length, cases: report.numTotalTests }));
