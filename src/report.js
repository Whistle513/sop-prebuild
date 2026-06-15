export function generateReport({
  mode,
  stage,
  feishuSources,
  localSources,
  findings,
  coverageRows,
  generatedAt = new Date().toISOString(),
}) {
  const summary = countBySeverity(findings);
  const conclusion = conclusionFor(findings);

  return `# SOP Prebuild Review Report

## Conclusion
${conclusion}

## Context
- Mode: ${mode}
- Stage: ${stage}
- Generated at: ${generatedAt}

## Data Sources
${sourceList('Feishu documents', feishuSources)}
${sourceList('Local documents', localSources)}

## Summary
- P0 Critical: ${summary['P0 Critical'] ?? 0}
- P1 High: ${summary['P1 High'] ?? 0}
- P2 Medium: ${summary['P2 Medium'] ?? 0}
- P3 Low: ${summary['P3 Low'] ?? 0}

## Key Findings
| Severity | Type | Feishu Evidence | Local Evidence | Analysis | Suggested Action |
|---|---|---|---|---|---|
${findings.length === 0 ? '| P3 Low | NONE | - | - | No differences detected by MVP checks. | Continue with normal human review. |' : findings.map(findingRow).join('\n')}

## Requirement Coverage
| Feishu Item | Local Design | Local Tasks | Test Plan | Status |
|---|---|---|---|---|
${coverageRows.length === 0 ? '| - | - | - | - | No requirements extracted. |' : coverageRows.map(coverageRow).join('\n')}

## Test Gaps
${listFindings(findings.filter((finding) => finding.type === 'UNTESTED'))}

## Risks And Open Questions
${listFindings(findings.filter((finding) => ['RISK', 'AMBIGUOUS'].includes(finding.type)))}

## Suggested Next Step
- Revise local design based on confirmed differences.
- Clarify or update Feishu documents if the source of truth is incomplete.
- Continue after accepting listed risks.
- Stop the task if the differences change the intended scope.
`;
}

function conclusionFor(findings) {
  if (findings.some((finding) => finding.severity === 'P0 Critical')) {
    return 'Recommended to revise before coding';
  }
  if (findings.length > 0) {
    return 'Needs human confirmation';
  }
  return 'Low-risk differences only';
}

function sourceList(title, sources) {
  if (sources.length === 0) return `- ${title}: none`;
  return sources.map((source) => `- ${title}: ${source.label ?? source.path} (${source.path ?? source.input ?? 'runtime input'})`).join('\n');
}

function findingRow(finding) {
  return [
    finding.severity,
    finding.type,
    finding.feishuEvidence,
    finding.localEvidence,
    finding.analysis,
    finding.suggestedAction,
  ].map(escapeCell).join(' | ').replace(/^/, '| ').replace(/$/, ' |');
}

function coverageRow(row) {
  return [
    row.feishuItem,
    row.localDesign,
    row.localTasks,
    row.testPlan,
    row.status,
  ].map(escapeCell).join(' | ').replace(/^/, '| ').replace(/$/, ' |');
}

function listFindings(findings) {
  if (findings.length === 0) return '- None detected by MVP checks.';
  return findings.map((finding) => `- ${finding.severity} ${finding.type}: ${finding.analysis}`).join('\n');
}

function countBySeverity(findings) {
  return findings.reduce((counts, finding) => {
    counts[finding.severity] = (counts[finding.severity] ?? 0) + 1;
    return counts;
  }, {});
}

function escapeCell(value) {
  return String(value ?? '-').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

