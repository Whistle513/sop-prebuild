import { stat } from 'node:fs/promises';
import path from 'node:path';
import fg from 'fast-glob';

const AUTO_PATTERNS = [
  'openspec/changes/*/proposal.md',
  'openspec/changes/*/design.md',
  'openspec/changes/*/tasks.md',
  'docs/superpowers/specs/*-design.md',
  '.comet/changes/*/proposal.md',
  '.comet/changes/*/design.md',
  '.comet/changes/*/tasks.md',
  'docs/**/*.md',
];

export async function detectLocalDocuments({ cwd = process.cwd(), localPaths = [] } = {}) {
  if (localPaths.length > 0) {
    return expandExplicitPaths({ cwd, localPaths });
  }

  const entries = await fg(AUTO_PATTERNS, {
    cwd,
    absolute: true,
    dot: true,
    onlyFiles: true,
    unique: true,
    ignore: ['node_modules/**', '.sop/**'],
  });

  return entries.map((entry) => ({
    kind: detectKind(entry),
    path: entry,
    label: labelForPath(entry),
  }));
}

async function expandExplicitPaths({ cwd, localPaths }) {
  const docs = [];

  for (const inputPath of localPaths) {
    const resolved = path.resolve(cwd, inputPath);
    const info = await stat(resolved);
    if (info.isDirectory()) {
      const entries = await fg(['**/*.md'], {
        cwd: resolved,
        absolute: true,
        dot: true,
        onlyFiles: true,
        unique: true,
      });
      docs.push(...entries.map((entry) => ({
        kind: 'explicit',
        path: entry,
        label: labelForPath(entry),
      })));
      continue;
    }

    docs.push({
      kind: 'explicit',
      path: resolved,
      label: labelForPath(resolved),
    });
  }

  return docs;
}

function detectKind(filePath) {
  if (filePath.includes(`${path.sep}openspec${path.sep}`)) return 'openspec';
  if (filePath.includes(`${path.sep}superpowers${path.sep}`)) return 'superpowers';
  if (filePath.includes(`${path.sep}.comet${path.sep}`)) return 'comet';
  return 'generic-markdown';
}

function labelForPath(filePath) {
  return path.basename(filePath);
}

