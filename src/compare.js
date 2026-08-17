const COMPARABLE_SECTIONS = [
  ['goals', 'goal'],
  ['requirements', 'requirement'],
  ['userFlows', 'user flow'],
  ['apiContracts', 'API contract'],
  ['dataModels', 'data model'],
  ['businessRules', 'business rule'],
  ['edgeCases', 'edge case'],
  ['acceptanceCriteria', 'acceptance criterion'],
];

const RISK_TERMS = [
  'fail',
  'failure',
  'error',
  'timeout',
  'retry',
  'rollback',
  'permission',
  'security',
  'migration',
  'compatibility',
];

export function compareModels({ feishuModels, localModels }) {
  const findings = [];
  const localItems = flattenModels(localModels);
  const feishuItems = flattenModels(feishuModels);

  for (const [section, label] of COMPARABLE_SECTIONS) {
    const remoteItems = feishuItems.filter((item) => item.section === section);
    const matchingLocalItems = localItems.filter((item) => item.section === section);

    for (const remote of remoteItems) {
      if (!hasSimilarItem(remote.text, matchingLocalItems)) {
        findings.push({
          severity: section === 'acceptanceCriteria' ? 'P0 Critical' : 'P1 High',
          type: 'MISSING',
          feishuEvidence: evidence(remote),
          localEvidence: 'Not found',
          analysis: `Feishu ${label} is not covered locally: ${remote.text}`,
          suggestedAction: `Add local design or task coverage for: ${remote.text}`,
          remote,
        });
      }
    }

    for (const local of matchingLocalItems) {
      if (!hasSimilarItem(local.text, remoteItems)) {
        findings.push({
          severity: 'P2 Medium',
          type: 'EXTRA',
          feishuEvidence: 'Not found',
          localEvidence: evidence(local),
          analysis: `Local ${label} is not present in Feishu sources: ${local.text}`,
          suggestedAction: 'Confirm whether this is intentional scope expansion or update the Feishu source.',
          local,
        });
      }
    }
  }

  findings.push(...findUntestedRequirements(feishuItems, localItems));
  findings.push(...findRisks(feishuItems, localItems));
  findings.push(...findAmbiguousItems(feishuItems, localItems));

  return dedupeFindings(findings);
}

export function buildCoverageRows({ feishuModels, localModels }) {
  const localItems = flattenModels(localModels);
  return flattenModels(feishuModels)
    .filter((item) => ['requirements', 'acceptanceCriteria'].includes(item.section))
    .map((item) => {
      const covered = hasSimilarItem(item.text, localItems);
      const tested = hasSimilarItem(item.text, localItems.filter((local) => local.section === 'testPlan'));
      return {
        feishuItem: item.text,
        localDesign: covered ? 'Covered' : 'Missing',
        localTasks: 'Not evaluated in MVP',
        testPlan: tested ? 'Covered' : 'Missing',
        status: covered && tested ? 'Covered' : 'Needs review',
      };
    });
}

function findUntestedRequirements(feishuItems, localItems) {
  const tests = localItems.filter((item) => item.section === 'testPlan');
  return feishuItems
    .filter((item) => ['requirements', 'acceptanceCriteria'].includes(item.section))
    .filter((item) => !hasSimilarItem(item.text, tests))
    .map((item) => ({
      severity: 'P1 High',
      type: 'UNTESTED',
      feishuEvidence: evidence(item),
      localEvidence: 'No matching test plan item found',
      analysis: `Feishu item lacks local test coverage: ${item.text}`,
      suggestedAction: `Add a test plan item for: ${item.text}`,
      remote: item,
    }));
}

function findRisks(feishuItems, localItems) {
  const localRiskText = localItems
    .filter((item) => item.section === 'risks')
    .map((item) => item.text)
    .join(' ');

  return feishuItems
    .filter((item) => RISK_TERMS.some((term) => item.text.toLowerCase().includes(term)))
    .filter((item) => !hasSimilarText(item.text, localRiskText))
    .map((item) => ({
      severity: 'P2 Medium',
      type: 'RISK',
      feishuEvidence: evidence(item),
      localEvidence: localRiskText || 'No local risk section found',
      analysis: `Potential risk is mentioned in Feishu but not analyzed locally: ${item.text}`,
      suggestedAction: 'Add local risk analysis, mitigation, and validation coverage.',
      remote: item,
    }));
}

function findAmbiguousItems(feishuItems, localItems) {
  return [...feishuItems, ...localItems]
    .filter((item) => /\b(tbd|todo|待定|暂定|后续|maybe|should)\b/i.test(item.text))
    .map((item) => ({
      severity: 'P2 Medium',
      type: 'AMBIGUOUS',
      feishuEvidence: item.origin === 'feishu' ? evidence(item) : 'Not applicable',
      localEvidence: item.origin === 'local' ? evidence(item) : 'Not applicable',
      analysis: `Ambiguous wording requires confirmation: ${item.text}`,
      suggestedAction: 'Clarify this item before implementation decisions depend on it.',
      [item.origin === 'feishu' ? 'remote' : 'local']: item,
    }));
}

function flattenModels(models) {
  return models.flatMap((model) => {
    const origin = model.source?.kind?.startsWith('feishu') ? 'feishu' : 'local';
    return Object.entries(model)
      .filter(([, value]) => Array.isArray(value))
      .flatMap(([section, items]) => items.map((item) => ({
        ...item,
        section,
        origin,
        source: item.source ?? model.source,
      })));
  });
}

function hasSimilarItem(text, candidates) {
  return candidates.some((candidate) => hasSimilarText(text, candidate.text));
}

function hasSimilarText(a, b) {
  const aTokens = tokens(a);
  const bTokens = tokens(b);
  if (aTokens.length === 0 || bTokens.length === 0) return false;

  const overlap = aTokens.filter((token) => bTokens.includes(token)).length;
  return overlap / Math.max(aTokens.length, bTokens.length) >= 0.45;
}

function tokens(value) {
  return [...new Set(value.toLowerCase().match(/[a-z0-9]+|[\u4e00-\u9fa5]/g) ?? [])]
    .filter((token) => token.length > 1 || /[\u4e00-\u9fa5]/.test(token))
    .filter((token) => !['user', 'can', 'the', 'and', 'for', 'with', 'when'].includes(token));
}

function evidence(item) {
  return `${item.source?.label ?? 'document'}: ${item.text}`;
}

function dedupeFindings(findings) {
  const seen = new Set();
  return findings.filter((finding) => {
    const key = `${finding.type}:${finding.analysis}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

