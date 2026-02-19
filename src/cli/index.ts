#!/usr/bin/env node

import { Command } from 'commander';
import { initCommand } from './commands/init.js';
import { generateCommand } from './commands/generate.js';
import { eventCatalogCommand } from './commands/eventcatalog.js';
import { statusCommand } from './commands/status.js';
import { costEstimateCommand } from './commands/cost-estimate.js';
import { configCommand } from './commands/config.js';
import { hookCommand } from './commands/hook.js';

const program = new Command();

program
  .name('codearchdoc')
  .description('AI-powered automatic code documentation generator')
  .version('1.1.0');

program
  .command('init')
  .description('Interactive setup wizard')
  .option('--provider <provider>', 'AI provider (claude, openai, deepseek)')
  .action(async (options) => {
    await initCommand(options);
  });

program
  .command('generate')
  .description('Generate or update documentation')
  .option('--full', 'Force full regeneration')
  .option('--only <type>', 'Generate only specific type (c4, classes, modules, blocks)')
  .option('--format <format>', 'Diagram format (mermaid, plantuml, drawio)')
  .option('--api-key <key>', 'API key for AI provider')
  .option('--provider <provider>', 'AI provider override')
  .option('--model <model>', 'Model override')
  .option('--output-dir <dir>', 'Output directory override')
  .option('--silent', 'Suppress output')
  .action(async (options) => {
    await generateCommand(options);
  });

program
  .command('eventcatalog')
  .description('Generate EventCatalog documentation for event-driven architecture')
  .option('--domain <domain>', 'Filter by domain')
  .option('--output-path <path>', 'EventCatalog output path override')
  .option('--no-schemas', 'Skip schema generation')
  .option('--event-version <version>', 'Default version for events (default: 1.0.0)')
  .option('--api-key <key>', 'API key for AI provider')
  .option('--provider <provider>', 'AI provider override (claude, openai, deepseek, gemini)')
  .option('--model <model>', 'Model override')
  .option('--silent', 'Suppress output')
  .option('--allprojects', 'Scan every immediate subdirectory as a separate project and merge results into a single EventCatalog')
  .option('--concurrency <n>', 'Number of parallel AI calls when using --allprojects (default: 3)')
  .action(async (options) => {
    await eventCatalogCommand(options);
  });

program
  .command('status')
  .description('Show what changed since last generation')
  .action(async () => {
    await statusCommand();
  });

program
  .command('cost-estimate')
  .description('Estimate token usage and cost before running')
  .option('--full', 'Estimate for full regeneration')
  .option('--api-key <key>', 'API key')
  .option('--provider <provider>', 'AI provider override')
  .action(async (options) => {
    await costEstimateCommand(options);
  });

program
  .command('config')
  .description('Manage configuration')
  .argument('<action>', 'Action to perform (set)')
  .argument('[args...]', 'Key and value')
  .action(async (action: string, args: string[]) => {
    await configCommand(action, args);
  });

program
  .command('hook')
  .description('Manage git hooks')
  .argument('<action>', 'Action to perform (install, uninstall)')
  .action(async (action: string) => {
    await hookCommand(action);
  });

program.parse();
