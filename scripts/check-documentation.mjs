import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

// Mechanical documentation checks only. Missing human evidence is reported,
// never converted into fake interview/QA/submission-complete status.
const root = process.cwd(), failures = [], warnings = [];
const required = ['README.md', 'ARCHITECTURE.md', 'BUILD_LOG.md', 'RETRO.md', 'TESTS.md',
  '.github/workflows/ci.yml', 'PRICING_SOURCES.md', 'MODEL_TIERS.md', 'PROMPTS.md',
  'GTM.md', 'UNIT_ECONOMICS.md', 'CUSTOMER_CONVERSATIONS.md', 'LANDING_COPY.md', 'METRICS.md'];
for (const file of required) if (!existsSync(file)) failures.push(`Missing required file: ${file}`);
const markdown = readdirSync(root).filter(name => name.endsWith('.md'));
function collect(dir) {
  for (const name of readdirSync(dir)) {
    const file = `${dir}/${name}`;
    if (statSync(file).isDirectory()) collect(file);
    else if (file.endsWith('.md')) markdown.push(file);
  }
}
collect('docs');
const read = file => readFileSync(file, 'utf8');
const withoutFences = text => text.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '');
function anchors(text) {
  const counts = new Map();
  return new Set([...withoutFences(text).matchAll(/^#{1,6}\s+(.+)$/gm)].map(match => {
    const base = match[1].toLowerCase().replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const count = counts.get(base) ?? 0;
    counts.set(base, count + 1);
    return count ? `${base}-${count}` : base;
  }));
}
let localLinks = 0, externalLinks = 0;
for (const file of markdown) {
  const text = withoutFences(read(file));
  for (const match of text.matchAll(/!?\[[^\]]*\]\((<[^>]+>|[^\s)]+)(?:\s+"[^"]*")?\)/g)) {
    const target = match[1].replace(/^<|>$/g, '');
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      try { new URL(target); externalLinks++; } catch { failures.push(`${file}: invalid URL`); }
      continue;
    }
    localLinks++;
    const [path, fragment] = target.split('#');
    const destination = path ? resolve(dirname(resolve(root, file)), decodeURIComponent(path)) : resolve(root, file);
    if (!existsSync(destination)) { failures.push(`${file}: missing local target ${target}`); continue; }
    if (fragment && destination.endsWith('.md') && !anchors(read(destination)).has(decodeURIComponent(fragment))) failures.push(`${file}: missing anchor ${target}`);
  }
}
const wordCount = text => text.trim().split(/\s+/).filter(Boolean).length;
const counts = {};
for (const [field, limit] of [['Headline', 10], ['Subheadline', 25]]) {
  const match = read('LANDING_COPY.md').match(new RegExp(`- ${field}: \\*\\*(.+?)\\*\\*`));
  const count = match ? wordCount(match[1]) : 0;
  counts[`Landing ${field}`] = count;
  if (!count || count > limit) failures.push(`Landing ${field}: missing or over ${limit} words`);
}
for (const [file, min, max] of [['GTM.md', 300, 700], ['UNIT_ECONOMICS.md', 300, 700], ['METRICS.md', 200, 500]]) {
  const count = wordCount(read(file)); counts[file] = count;
  if (count < min || count > max) failures.push(`${file}: ${count} whitespace words outside ${min}–${max}`);
}
for (const [index, section] of read('RETRO.md').split(/^## /m).slice(1).entries()) {
  const count = wordCount(section.slice(section.indexOf('\n'))); counts[`RETRO answer ${index + 1}`] = count;
  if (count < 150 || count > 400) failures.push(`RETRO answer ${index + 1}: outside 150–400 words`);
}
if (read('RETRO.md').split(/^## /m).length - 1 !== 5) failures.push('RETRO must contain five responses');
const screenshotLinks = [...read('README.md').matchAll(/!\[[^\]]*\]\((docs\/screenshots\/[^)]+)\)/g)];
if (screenshotLinks.length < 3) failures.push('README requires at least three genuine screenshots');
for (const [, file] of screenshotLinks) {
  const bytes = readFileSync(file);
  if (bytes[0] !== 255 || bytes[1] !== 216) failures.push(`${file}: expected original JPEG screenshot`);
}
const log = execFileSync('git', ['log', 'main', '--format=%aI|%cI|%h'], { encoding: 'utf8' }).trim().split('\n');
const authorDates = [...new Set(log.map(line => line.split('|')[0].slice(0, 10)))].filter(date => date >= '2026-12-16' && date <= '2026-12-21').sort();
const committerDates = [...new Set(log.map(line => line.split('|')[1].slice(0, 10)))].filter(date => date >= '2026-12-16' && date <= '2026-12-21').sort();
const utcAuthorDates = [...new Set(log.map(line => new Date(line.split('|')[0]).toISOString().slice(0, 10)))].filter(date => date >= '2026-12-15' && date <= '2026-12-21').sort();
if (authorDates.length < 5) failures.push('Fewer than five recorded author dates in the declared deadline-ending window');
if (read('CUSTOMER_CONVERSATIONS.md').match(/^## Conversation [1-3]/gm)?.length !== 3) failures.push('Three visibly incomplete interview templates required');
warnings.push('Interviews: 0/3 evidenced; template word counts are not completed interviews',
  'RETRO: candidate review, actual historical prompt failure and personal ratings/intervention remain missing',
  'BUILD_LOG: actual hours, earliest-day activity and daily-index confirmation remain missing',
  'Demo video, mobile/Lighthouse, live paid AI and email delivery remain missing/disabled',
  'External links checked for URL syntax only; historical price/evidence dates were not refreshed');
console.log(JSON.stringify({ status: failures.length ? 'failed' : 'mechanical-checks-passed', requiredFiles: required.length,
  markdownFiles: markdown.length, localLinks, externalLinks, screenshots: screenshotLinks.length, wordCounts: counts,
  recordedAuthorDates: authorDates, recordedCommitterDates: committerDates, utcAuthorDates,
  humanEvidenceWarnings: warnings, failures }, null, 2));
if (failures.length) process.exitCode = 1;
