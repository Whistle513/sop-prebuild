#!/usr/bin/env node
import { Command } from 'commander';

import { runReview } from '../src/review.js';
import { FeishuReadError } from '../src/readers.js';

const program = new Command();

program
  .name('sop-review')
  .description('Review Feishu source-of-truth documents against local AI coding documents.')
  .version('0.1.0');

program
  .command('review')
  .description('Generate an advisory SOP Prebuild Review report.')
  .requiredOption('--feishu <input>', 'Feishu document URL/token or local snapshot path', collect, [])
  .option('--local <path>', 'Local document file or directory. May be repeated.', collect, [])
  .option('--stage <stage>', 'Review stage', 'prebuild')
  .option('--mode <mode>', 'Review mode: active or passive', 'active')
  .option('--output <path>', 'Report output path')
  .action(async (options) => {
    try {
      const result = await runReview({
        cwd: process.cwd(),
        feishuInputs: options.feishu,
        localPaths: options.local,
        stage: options.stage,
        mode: options.mode,
        output: options.output,
      });

      console.log(`SOP Prebuild Review report written to: ${result.reportPath}`);
      console.log(`Findings: ${result.findings.length}`);
    } catch (error) {
      process.exitCode = exitCodeFor(error);
      console.error(error.message);
    }
  });

program.parseAsync(process.argv);

function collect(value, previous) {
  previous.push(value);
  return previous;
}

function exitCodeFor(error) {
  if (error instanceof FeishuReadError || error.code === 'FEISHU_READ_FAILED') return 2;
  if (error.code === 'NO_LOCAL_DOCS') return 3;
  if (error.code === 'REPORT_GENERATION_FAILED') return 4;
  return 1;
}

