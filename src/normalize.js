const SECTION_ALIASES = new Map([
  ['goal', 'goals'],
  ['goals', 'goals'],
  ['objective', 'goals'],
  ['objectives', 'goals'],
  ['scope', 'scope'],
  ['requirement', 'requirements'],
  ['requirements', 'requirements'],
  ['user flow', 'userFlows'],
  ['user flows', 'userFlows'],
  ['api', 'apiContracts'],
  ['api contract', 'apiContracts'],
  ['api contracts', 'apiContracts'],
  ['data model', 'dataModels'],
  ['data models', 'dataModels'],
  ['business rule', 'businessRules'],
  ['business rules', 'businessRules'],
  ['edge case', 'edgeCases'],
  ['edge cases', 'edgeCases'],
  ['acceptance criteria', 'acceptanceCriteria'],
  ['test plan', 'testPlan'],
  ['tests', 'testPlan'],
  ['risk', 'risks'],
  ['risks', 'risks'],
  ['open question', 'openQuestions'],
  ['open questions', 'openQuestions'],
]);

const EMPTY_MODEL = {
  title: '',
  background: [],
  goals: [],
  scope: [],
  requirements: [],
  userFlows: [],
  apiContracts: [],
  dataModels: [],
  businessRules: [],
  edgeCases: [],
  acceptanceCriteria: [],
  testPlan: [],
  risks: [],
  openQuestions: [],
};

export function normalizeDocument({ source, content }) {
  const model = structuredClone(EMPTY_MODEL);
  model.source = source;

  let currentSection = 'background';
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const headingText = cleanText(heading[2]);
      if (heading[1] === '#' && !model.title) {
        model.title = headingText;
      }
      currentSection = SECTION_ALIASES.get(normalizeKey(headingText)) ?? currentSection;
      continue;
    }

    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      addItem(model, currentSection, cleanText(bullet[1]), source);
      continue;
    }

    if (currentSection === 'background') {
      addItem(model, currentSection, cleanText(line), source);
    }
  }

  return model;
}

function addItem(model, section, text, source) {
  if (!text || !Array.isArray(model[section])) return;
  model[section].push({
    text,
    source,
  });
}

function normalizeKey(value) {
  return value.toLowerCase().replace(/[:：]/g, '').trim();
}

function cleanText(value) {
  return value.replace(/\s+/g, ' ').trim();
}

