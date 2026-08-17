import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

import { compareModels } from '../src/compare.js';
import { detectLocalDocuments } from '../src/local-docs.js';
import { normalizeDocument } from '../src/normalize.js';
import { generateReport } from '../src/report.js';
import { runReview } from '../src/review.js';

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(import.meta.dirname, '..');

test('detectLocalDocuments returns explicit markdown files with labels', async () => {
  const localPath = path.join(repoRoot, 'test/fixtures/local-design.md');

  const docs = await detectLocalDocuments({
    cwd: repoRoot,
    localPaths: [localPath],
  });

  assert.equal(docs.length, 1);
  assert.equal(docs[0].kind, 'explicit');
  assert.equal(docs[0].path, localPath);
});

test('compareModels reports missing, extra, untested, and risk findings', () => {
  const feishu = normalizeDocument({
    source: { label: 'Feishu PRD', path: 'test/fixtures/feishu-prd.md' },
    content: `# PRD
## Requirements
- User can save nickname changes.
- User can upload avatar image.
- User receives a clear error when avatar upload fails.
## Acceptance Criteria
- Avatar upload failure shows a retryable error.
`,
  });
  const local = normalizeDocument({
    source: { label: 'Local Design', path: 'test/fixtures/local-design.md' },
    content: `# Design
## Requirements
- User can save nickname changes.
- System validates nickname length.
## Test Plan
- Test valid nickname update.
`,
  });

  const findings = compareModels({ feishuModels: [feishu], localModels: [local] });

  assert(findings.some((finding) => finding.type === 'MISSING' && finding.analysis.includes('upload avatar image')));
  assert(findings.some((finding) => finding.type === 'EXTRA' && finding.analysis.includes('validates nickname length')));
  assert(findings.some((finding) => finding.type === 'UNTESTED' && finding.analysis.includes('upload avatar image')));
  assert(findings.some((finding) => finding.type === 'RISK' && finding.analysis.includes('upload fails')));
});

test('generateReport writes advisory language and findings table', () => {
  const report = generateReport({
    mode: 'passive',
    stage: 'prebuild',
    feishuSources: [{ label: 'Feishu PRD', path: 'prd.md' }],
    localSources: [{ label: 'Local Design', path: 'design.md' }],
    findings: [
      {
        severity: 'P1 High',
        type: 'MISSING',
        feishuEvidence: 'User can upload avatar image.',
        localEvidence: 'Not found',
        analysis: 'Feishu mentions avatar upload, but local docs do not.',
        suggestedAction: 'Add avatar upload design.',
      },
    ],
    coverageRows: [],
  });

  assert(report.includes('Needs human confirmation'));
  assert(report.includes('| P1 High | MISSING |'));
  assert(!report.includes('## Conclusion\nBlocked'));
});

test('runReview reads snapshot inputs and writes a report', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'sop-review-'));
  try {
    const output = path.join(dir, 'report.md');
    const result = await runReview({
      cwd: repoRoot,
      feishuInputs: [path.join(repoRoot, 'test/fixtures/feishu-prd.md')],
      localPaths: [path.join(repoRoot, 'test/fixtures/local-design.md')],
      mode: 'active',
      stage: 'prebuild',
      output,
    });

    const report = await readFile(output, 'utf8');
    assert.equal(result.reportPath, output);
    assert(result.findings.some((finding) => finding.type === 'MISSING'));
    assert(report.includes('SOP Prebuild Review Report'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('CLI review command writes report and exits zero for advisory findings', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'sop-review-cli-'));
  try {
    const output = path.join(dir, 'report.md');
    const { stdout } = await execFileAsync(
      process.execPath,
      [
        path.join(repoRoot, 'bin/sop-review.js'),
        'review',
        '--feishu',
        path.join(repoRoot, 'test/fixtures/feishu-prd.md'),
        '--local',
        path.join(repoRoot, 'test/fixtures/local-design.md'),
        '--mode',
        'active',
        '--output',
        output,
      ],
      { cwd: repoRoot },
    );

    const report = await readFile(output, 'utf8');
    assert(stdout.includes(output));
    assert(
      report.includes('Needs human confirmation')
      || report.includes('Recommended to revise before coding'),
    );
    assert(report.includes('MISSING'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
