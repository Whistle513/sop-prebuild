# SOP Prebuild Review MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a platform-neutral Node CLI that reads runtime Feishu/local document inputs, detects local design docs, compares them, and writes an advisory pre-coding review report.

**Architecture:** Implement a small ESM Node package with focused modules for document reading, local document detection, normalization, comparison, reporting, orchestration, and CLI parsing. Feishu MCP is represented by an injectable reader contract in the MVP, with local snapshot/file/URL placeholder handling so tests can run without network.

**Tech Stack:** Node.js ESM, built-in `node:test`, built-in `assert`, `commander`, `fast-glob`.

---

### Task 1: Project And Test Harness

**Files:**
- Modify: `package.json`
- Create: `test/fixtures/feishu-prd.md`
- Create: `test/fixtures/local-design.md`
- Create: `test/review.test.js`

- [ ] **Step 1: Add package scripts and CLI metadata**
  Update `package.json` to set `"type": "module"`, add a `bin` entry for `sop-review`, and add a `test` script using `node --test`.

- [ ] **Step 2: Create failing tests**
  Create tests covering local document detection, compare findings, report generation, and CLI execution.

- [ ] **Step 3: Run tests to verify they fail**
  Run `npm test`. Expected: tests fail because implementation modules do not exist.

### Task 2: Core Review Modules

**Files:**
- Create: `src/local-docs.js`
- Create: `src/readers.js`
- Create: `src/normalize.js`
- Create: `src/compare.js`
- Create: `src/report.js`
- Create: `src/review.js`

- [ ] **Step 1: Implement local document detection**
  Detect explicit local paths and common OpenSpec/Superpowers/Comet/Markdown paths.

- [ ] **Step 2: Implement reader contracts**
  Read local files and Feishu snapshot files. For HTTP Feishu links, return a clear MCP-required error unless a custom reader is injected.

- [ ] **Step 3: Implement normalization**
  Extract headings and simple requirement-like lines into a shared model.

- [ ] **Step 4: Implement comparison**
  Identify missing local coverage, extra local items, ambiguous items, untested requirements, and basic risks.

- [ ] **Step 5: Implement report generation**
  Generate advisory Markdown report with conclusion, sources, summary, findings, coverage, test gaps, risks, and suggested next steps.

- [ ] **Step 6: Implement orchestration**
  Combine readers, local detection, normalization, comparison, and reporting.

- [ ] **Step 7: Run tests to verify they pass**
  Run `npm test`. Expected: all tests pass.

### Task 3: CLI

**Files:**
- Create: `bin/sop-review.js`
- Modify: `package.json`

- [ ] **Step 1: Implement `sop-review review`**
  Support `--feishu`, `--local`, `--stage`, `--mode`, and `--output`.

- [ ] **Step 2: Map runtime failures to MVP exit codes**
  Return `0` for completed reviews, `2` for Feishu read failures, `3` for no local documents, and `4` for report generation failures.

- [ ] **Step 3: Run tests and CLI smoke test**
  Run `npm test` and a manual `node bin/sop-review.js review ...` smoke test. Expected: report file is written and command exits 0.

### Task 4: Documentation

**Files:**
- Create: `README.md`
- Modify: `docs/sop-prebuild-review-mvp-design.md`

- [ ] **Step 1: Document MVP usage**
  Add active and passive examples, including local snapshot usage for current MVP and Feishu MCP integration contract.

- [ ] **Step 2: Run final verification**
  Run `npm test` and the CLI smoke test again.

