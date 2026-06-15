import { readFile } from 'node:fs/promises';
import path from 'node:path';

export class FeishuReadError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'FeishuReadError';
    this.code = 'FEISHU_READ_FAILED';
    this.input = options.input;
  }
}

export async function readFeishuInput(input, { cwd = process.cwd(), feishuReader } = {}) {
  if (feishuReader) {
    return feishuReader(input);
  }

  if (isFeishuUrl(input)) {
    throw new FeishuReadError(
      `Feishu MCP reader is required for URL input: ${input}`,
      { input },
    );
  }

  const resolved = path.resolve(cwd, input);
  const content = await readFile(resolved, 'utf8');
  return {
    source: {
      kind: 'feishu-snapshot',
      label: path.basename(resolved),
      path: resolved,
      input,
    },
    content,
  };
}

export async function readLocalDocument(doc) {
  return {
    source: {
      kind: doc.kind,
      label: doc.label,
      path: doc.path,
    },
    content: await readFile(doc.path, 'utf8'),
  };
}

function isFeishuUrl(input) {
  return /^https?:\/\/.*(feishu|larksuite)\./i.test(input);
}

