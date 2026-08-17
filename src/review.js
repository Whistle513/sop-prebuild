import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { compareModels, buildCoverageRows } from './compare.js';
import { detectLocalDocuments } from './local-docs.js';
import { normalizeDocument } from './normalize.js';
import { generateReport } from './report.js';
import { readFeishuInput, readLocalDocument } from './readers.js';

export async function runReview({
  cwd = process.cwd(),
  feishuInputs = [],
  localPaths = [],
  mode = 'active',
  stage = 'prebuild',
  output,
  feishuReader,
} = {}) {
  if (feishuInputs.length === 0) {
    throw new Error('At least one Feishu document input is required.');
  }

  const localDocs = await detectLocalDocuments({ cwd, localPaths });
  if (localDocs.length === 0) {
    const error = new Error('No local documents found.');
    error.code = 'NO_LOCAL_DOCS';
    throw error;
  }

  const feishuDocs = await Promise.all(
    feishuInputs.map((input) => readFeishuInput(input, { cwd, feishuReader })),
  );
  const localReadResults = await Promise.all(localDocs.map(readLocalDocument));

  const feishuModels = feishuDocs.map(normalizeDocument);
  const localModels = localReadResults.map(normalizeDocument);
  const findings = compareModels({ feishuModels, localModels });
  const coverageRows = buildCoverageRows({ feishuModels, localModels });
  const report = generateReport({
    mode,
    stage,
    feishuSources: feishuDocs.map((doc) => doc.source),
    localSources: localReadResults.map((doc) => doc.source),
    findings,
    coverageRows,
  });

  const reportPath = output
    ? path.resolve(cwd, output)
    : path.resolve(cwd, '.sop/runs/latest/reports/prebuild-review.md');

  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, report);

  return {
    reportPath,
    findings,
    coverageRows,
  };
}

