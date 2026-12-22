// Builds docs/qa/QA_REPORT.md and docs/qa/ISSUES.json from issues.data.mjs.
import { writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

import { ENV, issues } from './issues.data.mjs';

const qa = join(dirname(fileURLToPath(import.meta.url)), '..');
const order = { P0: 0, P1: 1, P2: 2, P3: 3, P4: 4 };
const sorted = [...issues].sort((a, b) => order[a.severity] - order[b.severity] || a.id.localeCompare(b.id));

const ids = new Set();
for (const i of issues) {
  if (ids.has(i.id)) throw new Error(`duplicate ${i.id}`);
  ids.add(i.id);
}

const link = (e) => (e.startsWith('evidence/') || e.startsWith('tools/') ? `[${e}](${e.split('#')[0]})${e.includes('#') ? ` (${e.split('#')[1]})` : ''}` : `\`${e}\``);

const section = (i) => `### ${i.id} — ${i.title}

| Field | Value |
|---|---|
| Category | ${i.category} |
| Severity | **${i.severity}** |
| Confidence | ${i.confidence} |
| Platform | ${i.platform} |
| Screen / feature | ${i.area} |
| Test environment | ${ENV[i.env]} |
| Frequency | ${i.frequency} |
| Must fix before release | ${i.blocker ? '**Yes**' : 'No'} |
| Estimated effort | ${i.effort} |
| Dependencies | ${i.deps} |

**Reproduction steps**
${i.steps.map((s, n) => `${n + 1}. ${s}`).join('\n')}

**Expected:** ${i.expected}

**Actual:** ${i.actual}

**User impact:** ${i.userImpact}

**Technical impact:** ${i.techImpact}

**Evidence:** ${i.evidence.map(link).join(', ')}

**Relevant files:** ${i.files.map((f) => `\`${f}\``).join(', ')}

**Root cause (${i.kind === 'suspected' ? 'suspected' : 'confirmed'}):** ${i.rootCause}

**Recommended solution:** ${i.fix}

**Acceptance criteria:** ${i.acceptance}

**Regression tests:** ${i.regression}
`;

const groups = [
  ['Confirmed defects', (i) => i.kind === 'confirmed'],
  ['Suspected problems and unverified requirements', (i) => i.kind === 'suspected'],
  ['Improvement opportunities', (i) => i.kind === 'improvement'],
];

const count = (sev) => issues.filter((i) => i.severity === sev).length;
const index = sorted
  .map((i) => `| [${i.id}](#${i.id.toLowerCase()}--${i.title.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-')}) | ${i.severity} | ${i.category} | ${i.title} | ${i.blocker ? 'Yes' : 'No'} |`)
  .join('\n');

const md = `# Gol Ya Pooch — QA report

Audit date: 2026-12-22. Code under test: \`808d8c9\` (HEAD, 2026-12-20) **plus 97 uncommitted changes** in the working tree, app version 1.10.1 (versionCode 11001).
Generated from \`tools/issues.data.mjs\` by \`node docs/qa/tools/build-report.mjs\`; edit the data file, not this page.

## Test environments

${Object.entries(ENV).map(([k, v]) => `- **${k}**: ${v}`).join('\n')}

Nothing was run against production except two read-only GET requests (\`/api\` and \`/.well-known/assetlinks.json\`).

## Summary

| Severity | Count |
|---|---|
| P0 — release blocker | ${count('P0')} |
| P1 — critical | ${count('P1')} |
| P2 — important | ${count('P2')} |
| P3 — polish | ${count('P3')} |
| P4 — future | ${count('P4')} |
| **Total** | **${issues.length}** |

| ID | Sev | Category | Title | Blocks release |
|---|---|---|---|---|
${index}

${groups
  .map(([name, pick]) => {
    const list = sorted.filter(pick);
    return `## ${name}\n\n${list.map(section).join('\n---\n\n')}`;
  })
  .join('\n\n')}
`;

writeFileSync(join(qa, 'QA_REPORT.md'), md);

const json = {
  generated: '2026-12-22',
  commit: '808d8c9 + uncommitted working tree',
  appVersion: '1.10.1 (11001)',
  environments: ENV,
  counts: Object.fromEntries(['P0', 'P1', 'P2', 'P3', 'P4'].map((s) => [s, count(s)])),
  issues: sorted.map((i) => ({
    id: i.id,
    title: i.title,
    category: i.category,
    classification: i.kind,
    severity: i.severity,
    confidence: i.confidence,
    status: 'open',
    releaseBlocking: i.blocker,
    platform: i.platform,
    area: i.area,
    environment: i.env,
    frequency: i.frequency,
    evidence: i.evidence,
    files: i.files,
    rootCause: i.rootCause,
    recommendation: i.fix,
    effort: i.effort,
    dependencies: i.deps,
    acceptanceCriteria: i.acceptance,
    regressionTests: i.regression,
  })),
};
writeFileSync(join(qa, 'ISSUES.json'), JSON.stringify(json, null, 2) + '\n');
console.log(`wrote ${issues.length} issues`, json.counts);
