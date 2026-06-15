---
name: sop-prebuild-review
description: Use when a development task includes Feishu PRD/TRD/document links, or when the user asks to review, compare, audit, or check consistency between Feishu documents and local AI coding documents.
---

# SOP Prebuild Review

Use this skill to compare Feishu source-of-truth documents with local requirements/design documents before implementation.

## Modes

- **Passive mode**: development task with Feishu links. Run after requirements/design, before coding/TDD/file edits.
- **Active mode**: user explicitly asks to review/compare/audit/check consistency. Run immediately against provided documents.

## Hard Rule

When a development task includes Feishu document links, do not start coding, TDD, or implementation file edits until:

1. Local requirements/design documents exist.
2. Feishu documents have been read through Feishu MCP, lark-cli, or another available Feishu document tool.
3. Feishu snapshots have been saved locally.
4. `sop-review` has produced a report.
5. The user has confirmed the next step.

## Passive Workflow

1. Extract Feishu PRD/TRD/document links from the user request.
2. Complete local requirements analysis and technical design using the current workflow, such as Superpowers, OpenSpec, Comet, or plain Markdown.
3. Pause before coding.
4. Read each Feishu document through Feishu MCP. If only `lark-cli` is available, fetch the doc with `lark-cli docs +fetch --api-version v2 --doc "<url>"`.
5. Save fetched content as Markdown snapshots:

```text
.sop/runs/<timestamp>/feishu/prd.md
.sop/runs/<timestamp>/feishu/trd.md
```

6. Run:

```bash
node bin/sop-review.js review \
  --feishu .sop/runs/<timestamp>/feishu/prd.md \
  --feishu .sop/runs/<timestamp>/feishu/trd.md \
  --local <local-design-file-or-dir> \
  --mode passive \
  --stage prebuild \
  --output .sop/runs/<timestamp>/reports/prebuild-review.md
```

7. Summarize the report and ask the user to choose:
   - revise local design
   - clarify or update Feishu documents
   - accept listed risks and continue coding
   - stop the task

## Active Review

When the user explicitly asks for a review:

```bash
node bin/sop-review.js review \
  --feishu .sop/runs/<timestamp>/feishu/prd.md \
  --local <local-design-file-or-dir> \
  --mode active \
  --stage prebuild \
  --output .sop/runs/<timestamp>/reports/prebuild-review.md
```

Active mode produces the report only. Do not assume coding should start.

## Notes

- Differences are advisory, not process failures.
- `sop-review` exits `0` when a report is generated, even if differences exist.
- Real Feishu URLs must be fetched by the host AI coding tool first, then passed to the CLI as local Markdown snapshots.
- If Feishu access fails, report the access issue and ask the user to authorize or provide exported Markdown.

