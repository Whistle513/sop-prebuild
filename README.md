<<<<<<< HEAD
# sop-prebuild
=======
# SOP Prebuild

Platform-neutral advisory review for AI coding workflows, packaged as a Codex-style plugin.

SOP Prebuild compares Feishu source-of-truth documents with local AI coding documents after requirements/design and before coding. It outputs a Markdown report with differences, risks, test gaps, and suggested actions. The report is advisory; humans decide what to do next.

## What It Provides

- `.codex-plugin/plugin.json` for Codex plugin installation.
- `skills/sop-prebuild-review/SKILL.md` as the shared workflow skill.
- `bin/sop-review.js` CLI and `src/` core modules.
- `platforms/claude-code/`, `platforms/codex/`, and `platforms/cursor/` adapters/rules.

## Usage

Active review:

```bash
node bin/sop-review.js review \
  --feishu test/fixtures/feishu-prd.md \
  --local test/fixtures/local-design.md \
  --mode active \
  --output .sop/runs/latest/reports/prebuild-review.md
```

Passive workflow checkpoint:

```bash
node bin/sop-review.js review \
  --feishu test/fixtures/feishu-prd.md \
  --local openspec/changes/example \
  --mode passive \
  --stage prebuild
```

## Current Feishu Reader Behavior

The MVP core supports an injectable Feishu reader contract for platform integrations.

For local testing, `--feishu` may point to a local Markdown snapshot. For real Feishu URLs, the current CLI returns a clear "Feishu MCP reader is required" error. Claude Code, Codex, Cursor, or another wrapper should call the core with a Feishu MCP-backed reader, or a future CLI version can add a lark-cli fallback.

## Workflow Rule

If a development task includes Feishu document links, AI coding should pause after local requirements/design documents are generated. Run SOP Prebuild Review, show the report, and wait for human confirmation before coding, TDD, or file modification continues.

## Exit Codes

- `0`: Review completed. Differences may still exist in the report.
- `1`: Generic runtime failure.
- `2`: Feishu document could not be read.
- `3`: No local documents found.
- `4`: Report generation failed.

## Test

```bash
npm test
```

## Install As A Plugin

Clone this repository:

```bash
git clone https://github.com/Whistle513/sop-prebuild.git
cd sop-prebuild
npm install
npm test
```

For Codex plugin usage, install or load the repository as a local plugin according to your Codex plugin workflow. The plugin manifest is:

```text
.codex-plugin/plugin.json
```

For Claude Code, copy or symlink:

```text
skills/sop-prebuild-review/SKILL.md
```

to:

```text
.claude/skills/sop-prebuild-review/SKILL.md
```

For Cursor, copy:

```text
platforms/cursor/sop-prebuild-review.mdc
```

to:

```text
.cursor/rules/sop-prebuild-review.mdc
```
>>>>>>> ac0a3e0 (feat: scaffold sop prebuild plugin)
