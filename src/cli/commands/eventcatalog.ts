import { join } from 'node:path';
import { readdir } from 'node:fs/promises';
import { loadConfig, type CLIFlags, type Config } from '../../config/config.loader.js';
import { createProvider } from '../../providers/provider.factory.js';
import { scanCodebase } from '../../core/scanner.js';
import { chunkFiles } from '../../core/chunker.js';
import { buildCompactContext } from '../../utils/token.utils.js';
import { formatFileTree } from '../../utils/file.utils.js';
import { eventCatalogPrompt } from '../../prompts/eventcatalog.prompt.js';
import { generateEventCatalogFiles } from '../../core/eventcatalog-assembler.js';
import type { EventCatalogData } from '../../types/eventcatalog.types.js';
import { startSpinner, succeedSpinner, failSpinner } from '../ui/spinner.js';

interface EventCatalogOptions extends CLIFlags {
  domain?: string;
  outputPath?: string;
  noSchemas?: boolean;
  eventVersion?: string;
  allprojects?: boolean;
  concurrency?: string;
}

interface ProjectContext {
  projectDir: string;
  projectName: string;
  projectConfig: Config;
  codeContext: string;
  projectTree: string;
}

async function analyzeWithRetry(
  provider: any,
  prompt: string,
  context: string,
  retries: number,
  label: string,
  jsonMode = false,
): Promise<string> {
  let lastError: Error | null = null;
  for (let i = 0; i < retries; i++) {
    try {
      return jsonMode
        ? await provider.analyzeJson(prompt, context)
        : await provider.analyze(prompt, context);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (i < retries - 1) {
        console.log(`[WARN] ${label} failed (attempt ${i + 1}/${retries}), retrying...`);
        await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
  }
  throw lastError;
}

/**
 * Returns immediate subdirectories of parentDir, excluding hidden dirs (starting with '.').
 */
async function discoverProjectDirs(parentDir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(parentDir, { withFileTypes: true });
  } catch {
    return [];
  }
  const dirs: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.')) continue;
    dirs.push(join(parentDir, entry.name));
  }
  return dirs.sort();
}

/**
 * Returns a deep copy of data where every ID is prefixed with `{projectName}_`
 * and all cross-reference fields are updated accordingly.
 */
function namespaceEventCatalogData(data: EventCatalogData, projectName: string): EventCatalogData {
  const prefix = (id: string) => `${projectName}_${id}`;
  return {
    events: data.events.map((e) => ({ ...e, id: prefix(e.id) })),
    services: data.services.map((s) => ({
      ...s,
      id: prefix(s.id),
      sends: s.sends.map(prefix),
      receives: s.receives.map(prefix),
    })),
    domains: data.domains.map((d) => ({
      ...d,
      id: prefix(d.id),
      services: d.services.map(prefix),
      sends: d.sends.map(prefix),
      receives: d.receives.map(prefix),
    })),
  };
}

/**
 * Merges multiple EventCatalogData results into one. ID collisions are
 * impossible because each project's data has already been namespaced.
 */
function mergeEventCatalogResults(results: EventCatalogData[]): EventCatalogData {
  return {
    events: results.flatMap((r) => r.events),
    services: results.flatMap((r) => r.services),
    domains: results.flatMap((r) => r.domains),
  };
}

/**
 * Parses and sanitizes an AI JSON response into EventCatalogData.
 * Returns null on failure (parse error or unexpected structure).
 */
function parseAndSanitize(raw: string, label: string): EventCatalogData | null {
  let eventData: EventCatalogData;

  try {
    let cleaned = raw
      .replace(/^```json\s*/m, '')
      .replace(/^```\s*/m, '')
      .replace(/```\s*$/m, '')
      .trim();
    const s = cleaned.indexOf('{');
    const e = cleaned.lastIndexOf('}');
    if (s !== -1 && e !== -1 && s < e) cleaned = cleaned.slice(s, e + 1);
    eventData = JSON.parse(cleaned);
  } catch (parseErr) {
    const msg = parseErr instanceof Error ? parseErr.message : String(parseErr);
    console.warn(`\n  WARNING: [${label}] Could not parse AI JSON — skipping. Reason: ${msg}`);
    return null;
  }

  // Normalize structure: handle wrapped or flat-array responses
  if (!eventData.events && !eventData.services && !eventData.domains) {
    const keys = Object.keys(eventData);
    const objectWrapper = keys.find((k) => {
      const v = (eventData as any)[k];
      return (
        v &&
        typeof v === 'object' &&
        !Array.isArray(v) &&
        ('events' in v || 'services' in v || 'domains' in v)
      );
    });
    if (objectWrapper) {
      eventData = (eventData as any)[objectWrapper] as EventCatalogData;
    } else {
      const arrayWrapper = keys.find((k) => Array.isArray((eventData as any)[k]));
      if (arrayWrapper) {
        const items: any[] = (eventData as any)[arrayWrapper];
        eventData = {
          events: items.map((item: any) => ({
            id: item.id ?? item.name?.replace(/\s+/g, '') ?? 'UnknownEvent',
            name: item.name ?? item.id,
            version: item.version ?? '1.0.0',
            summary: item.summary ?? item.description ?? '',
            description: item.description ?? item.summary ?? '',
            schema: item.schema && typeof item.schema === 'object' ? item.schema : undefined,
            sourceFiles: item.sourceFiles ?? [],
          })),
          services: [],
          domains: [],
        };
      } else {
        console.warn(`\n  WARNING: [${label}] Unexpected AI response shape — skipping.`);
        return null;
      }
    }
  }

  // Fill missing arrays
  eventData.events ??= [];
  eventData.services ??= [];
  eventData.domains ??= [];

  // Sanitize events
  eventData.events = (eventData.events as any[])
    .filter((e) => e && (e.id || e.name))
    .map((e: any) => {
      const rawId = e.id ?? e.name ?? 'UnknownEvent';
      const id = String(rawId).replace(/\s+/g, '');
      return {
        id,
        name: String(e.name ?? id),
        version: String(e.version ?? '1.0.0'),
        summary: String(e.summary ?? e.description ?? ''),
        description: String(e.description ?? e.summary ?? ''),
        schema: e.schema && typeof e.schema === 'object' ? e.schema : undefined,
        sourceFiles: Array.isArray(e.sourceFiles) ? e.sourceFiles : [],
      };
    });

  // Sanitize services
  eventData.services = (eventData.services as any[])
    .filter((s) => s && (s.id || s.name))
    .map((s: any) => {
      const rawId = s.id ?? s.name ?? 'UnknownService';
      const id = String(rawId).replace(/\s+/g, '');
      return {
        id,
        name: String(s.name ?? id),
        version: String(s.version ?? '1.0.0'),
        summary: String(s.summary ?? s.description ?? ''),
        description: String(s.description ?? s.summary ?? ''),
        sends: Array.isArray(s.sends) ? s.sends.map(String) : [],
        receives: Array.isArray(s.receives) ? s.receives.map(String) : [],
        sourceFiles: Array.isArray(s.sourceFiles) ? s.sourceFiles : [],
      };
    });

  // Sanitize domains
  eventData.domains = (eventData.domains as any[])
    .filter((d) => d && (d.id || d.name))
    .map((d: any) => {
      const rawId = d.id ?? d.name ?? 'UnknownDomain';
      const id = String(rawId).replace(/\s+/g, '');
      return {
        id,
        name: String(d.name ?? id),
        version: String(d.version ?? '1.0.0'),
        summary: String(d.summary ?? d.description ?? ''),
        services: Array.isArray(d.services) ? d.services.map(String) : [],
        sends: Array.isArray(d.sends) ? d.sends.map(String) : [],
        receives: Array.isArray(d.receives) ? d.receives.map(String) : [],
      };
    });

  return eventData;
}

/**
 * Phase 1 (pure I/O — runs fully in parallel across projects):
 * Scans the project directory, chunks files, and builds the AI prompt context.
 * Returns null when the project has no scannable files (skip it silently).
 */
async function prepareProjectContext(
  projectDir: string,
  projectName: string,
  rootConfig: Config,
  provider: any,
  options: EventCatalogOptions,
  log: (msg: string) => void,
): Promise<ProjectContext | null> {
  let projectConfig: Config;
  try {
    projectConfig = await loadConfig(projectDir, {
      apiKey: options.apiKey,
      provider: options.provider ?? rootConfig.provider,
      model: options.model ?? rootConfig.model,
      silent: options.silent,
    });
  } catch {
    projectConfig = rootConfig;
  }

  const scanResult = await scanCodebase(projectDir, projectConfig);
  log(`  [${projectName}] Scanned ${scanResult.files.length} files`);

  if (scanResult.files.length === 0) {
    log(`  [${projectName}] Skipping — no files found`);
    return null;
  }

  const chunks = await chunkFiles(scanResult.files);
  const maxInputTokens = provider.getMaxInputTokens();
  const contextBudget = Math.floor(maxInputTokens * 0.7);
  const codeContext = buildCompactContext(chunks, contextBudget);
  const projectTree = formatFileTree(scanResult.files);

  return { projectDir, projectName, projectConfig, codeContext, projectTree };
}

/**
 * Phase 2 (AI-bound — runs under a concurrency semaphore):
 * Calls the AI with the pre-built context, then parses and namespaces the result.
 * Returns namespaced EventCatalogData or null on failure (without throwing).
 */
async function callAIForProject(
  ctx: ProjectContext,
  provider: any,
): Promise<EventCatalogData | null> {
  const { projectName, projectConfig, codeContext, projectTree } = ctx;

  let rawResponse: string;
  try {
    const prompt = eventCatalogPrompt(projectTree, codeContext, projectConfig.language);
    rawResponse = await analyzeWithRetry(
      provider,
      prompt,
      '',
      3,
      `[${projectName}] EventCatalog`,
      true,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`\n  WARNING: [${projectName}] AI analysis failed — skipping. Reason: ${msg}`);
    return null;
  }

  const eventData = parseAndSanitize(rawResponse, projectName);
  if (!eventData) return null;

  return namespaceEventCatalogData(eventData, projectName);
}

/**
 * Runs up to `concurrency` AI calls at the same time using a promise-based
 * semaphore. Scan/chunk work (Phase 1) was already done in full parallel.
 */
async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  concurrency: number,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;

  async function worker(): Promise<void> {
    while (next < tasks.length) {
      const idx = next++;
      results[idx] = await tasks[idx]!();
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * Orchestrates the --allprojects flow using a two-phase parallel pipeline:
 *   Phase 1 — scan + chunk (fully parallel, pure disk I/O, no API limits)
 *   Phase 2 — AI calls (limited to `concurrency` simultaneous requests)
 * Then merges all results into a single unified EventCatalog.
 */
async function runAllProjectsMode(
  projectRoot: string,
  rootConfig: Config,
  provider: any,
  options: EventCatalogOptions,
  log: (msg: string) => void,
  silent: boolean,
): Promise<void> {
  const concurrency = Math.max(1, parseInt(options.concurrency ?? '3', 10) || 3);

  log('\n[allprojects] Discovering subdirectories...');

  const projectDirs = await discoverProjectDirs(projectRoot);

  if (projectDirs.length === 0) {
    log('\n[WARN] No subdirectories found in ' + projectRoot);
    log('Make sure you run this command from the monorepo/workspace root.');
    return;
  }

  const projectNames = projectDirs.map(
    (d, i) => d.replace(/\\/g, '/').split('/').pop() ?? `project${i}`,
  );

  log(`\nFound ${projectDirs.length} project(s) to analyze:`);
  projectNames.forEach((n) => log(`  - ${n}`));

  // ── Phase 1: scan + chunk all projects in full parallel ──────────────────
  log(`\nPhase 1/2 — Scanning all projects in parallel...`);
  if (!silent) startSpinner('Scanning all projects...');

  const scanTasks = projectDirs.map(
    (projectDir, i) => () =>
      prepareProjectContext(projectDir, projectNames[i]!, rootConfig, provider, options, log),
  );
  const contexts = await Promise.all(scanTasks.map((t) => t()));

  const validContexts = contexts.filter((c): c is ProjectContext => c !== null);
  const skippedAfterScan = projectNames.filter((_, i) => contexts[i] === null);

  if (!silent) succeedSpinner(`Scanned ${projectDirs.length} project(s)`);
  log(
    `  ${validContexts.length} project(s) have files to analyze` +
      (skippedAfterScan.length > 0 ? ` · ${skippedAfterScan.length} skipped (no files)` : ''),
  );

  if (validContexts.length === 0) {
    log('\n[WARN] No projects produced usable event catalog data. Nothing written.');
    return;
  }

  // ── Phase 2: AI calls with controlled concurrency ────────────────────────
  log(
    `\nPhase 2/2 — Calling AI for ${validContexts.length} project(s) (concurrency: ${concurrency})...`,
  );
  if (!silent) startSpinner(`Analyzing with AI (${concurrency} parallel slots)...`);

  let completed = 0;
  const aiTasks = validContexts.map((ctx) => async () => {
    const result = await callAIForProject(ctx, provider);
    completed++;
    if (!silent)
      startSpinner(
        `AI analysis: ${completed}/${validContexts.length} done — last: ${ctx.projectName}`,
      );
    return result;
  });

  const aiResults = await runWithConcurrency(aiTasks, concurrency);

  if (!silent) succeedSpinner(`AI analysis complete`);

  const results: EventCatalogData[] = [];
  const failed: string[] = [...skippedAfterScan];

  validContexts.forEach((ctx, i) => {
    const result = aiResults[i];
    if (result === null || result === undefined) {
      failed.push(ctx.projectName);
    } else {
      log(
        `  [OK] ${ctx.projectName}: ${result.events.length} events, ${result.services.length} services`,
      );
      results.push(result);
    }
  });

  if (results.length === 0) {
    log('\n[WARN] No projects produced usable event catalog data. Nothing written.');
    if (failed.length > 0) {
      log('Failed/skipped projects: ' + failed.join(', '));
    }
    return;
  }

  log(`\nMerging results from ${results.length} project(s)...`);
  const merged = mergeEventCatalogResults(results);

  const outputDir = options.outputPath
    ? join(projectRoot, options.outputPath)
    : join(projectRoot, rootConfig.outputDir);

  log('\nWriting merged EventCatalog...');
  if (!silent) startSpinner('Writing EventCatalog structure...');

  await generateEventCatalogFiles(merged, outputDir, {
    includeSchemas: !options.noSchemas,
    defaultVersion: options.eventVersion ?? '1.0.0',
  });

  if (!silent) succeedSpinner('Merged EventCatalog files generated');

  const ecDir = join(outputDir, 'eventcatalog');
  log(`\n[OK] EventCatalog generated at ${ecDir}`);
  log(
    `\nSummary: ${merged.events.length} events · ${merged.services.length} services · ${merged.domains.length} domains` +
      ` (from ${results.length} project(s))`,
  );

  if (failed.length > 0) {
    log(
      `\n[WARN] ${failed.length} project(s) were skipped due to errors or no files: ${failed.join(', ')}`,
    );
  }

  log('\nNext steps:');
  log(`  1. cd ${ecDir}`);
  log('  2. npm install -D @eventcatalog/eventcatalog');
  log('  3. npx eventcatalog dev');
  log('  4. Open http://localhost:3000');
}

export async function eventCatalogCommand(options: EventCatalogOptions): Promise<void> {
  const projectRoot = process.cwd();
  const config = await loadConfig(projectRoot, options);
  const provider = createProvider(config);
  const silent = options.silent ?? false;

  function log(msg: string): void {
    if (!silent) console.log(msg);
  }

  // --allprojects mode: scan each immediate subdirectory as a separate project
  if (options.allprojects) {
    await runAllProjectsMode(projectRoot, config, provider, options, log, silent);
    return;
  }

  log('\nScanning codebase for events...');
  if (!silent) startSpinner('Scanning files...');
  const scanResult = await scanCodebase(projectRoot, config);
  if (!silent) succeedSpinner(`Scanned ${scanResult.files.length} files`);

  if (scanResult.files.length === 0) {
    log('\n[WARN] No files found. Check your ignore patterns in .codearchdoc.yml');
    return;
  }

  if (!silent) startSpinner('Preparing context...');
  const chunks = await chunkFiles(scanResult.files);
  const maxInputTokens = provider.getMaxInputTokens();
  const contextBudget = Math.floor(maxInputTokens * 0.7);
  const codeContext = buildCompactContext(chunks, contextBudget);
  const projectTree = formatFileTree(scanResult.files);
  if (!silent) succeedSpinner('Context prepared');

  log('\nAnalyzing event-driven patterns with AI...');
  if (!silent) startSpinner('Detecting events, publishers, and subscribers...');

  try {
    const prompt = eventCatalogPrompt(projectTree, codeContext, config.language);
    const response = await analyzeWithRetry(provider, prompt, '', 3, 'EventCatalog', true);

    if (!silent) succeedSpinner('Event analysis complete');

    log('\nParsing event catalog data...');

    const eventData = parseAndSanitize(response, 'EventCatalog');
    if (!eventData) {
      if (!silent) failSpinner('Failed to parse AI response as JSON');
      throw new Error('Failed to parse EventCatalog data. The AI may have returned invalid JSON.');
    }

    // Filter by domain if specified
    if (options.domain) {
      const domainFilter = eventData.domains.find((d) => d.id === options.domain);
      if (domainFilter) {
        const domainEventIds = [...(domainFilter.sends ?? []), ...(domainFilter.receives ?? [])];
        eventData.events = eventData.events.filter((e) => domainEventIds.includes(e.id));
        eventData.services = eventData.services.filter((s) =>
          domainFilter.services.includes(s.id),
        );
        eventData.domains = [domainFilter];
        log(`\nFiltering by domain: ${options.domain}`);
      } else {
        log(`\n[WARN] Domain '${options.domain}' not found. Available domains:`);
        eventData.domains.forEach((d) => log(`   - ${d.id}`));
        return;
      }
    }

    if (
      eventData.events.length === 0 &&
      eventData.services.length === 0 &&
      eventData.domains.length === 0
    ) {
      log('\n[WARN] No event-driven patterns detected in the codebase.');
      log('This could mean:');
      log('  - The project does not use event-driven architecture');
      log('  - Events use naming patterns not recognized by the AI');
      log('  - The codebase is too small or filtered by ignore patterns');
      return;
    }

    log('\nGenerating EventCatalog files...');
    if (!silent) startSpinner('Writing EventCatalog structure...');

    const outputDir = options.outputPath
      ? join(projectRoot, options.outputPath)
      : join(projectRoot, config.outputDir);

    await generateEventCatalogFiles(eventData, outputDir, {
      includeSchemas: !options.noSchemas,
      defaultVersion: options.eventVersion ?? '1.0.0',
    });

    if (!silent) succeedSpinner('EventCatalog files generated');

    const ecDir = join(outputDir, 'eventcatalog');
    log(`\n[OK] EventCatalog generated at ${ecDir}`);
    log(
      `\nSummary: ${eventData.events.length} events · ${eventData.services.length} services · ${eventData.domains.length} domains`,
    );

    if (eventData.events.length > 0) {
      log('\nEvents:');
      eventData.events.slice(0, 8).forEach((e) => log(`   - ${e.name} (v${e.version || '1.0.0'})`));
      if (eventData.events.length > 8) {
        log(`   ... and ${eventData.events.length - 8} more`);
      }
    }

    if (eventData.services.length > 0) {
      log('\nServices:');
      eventData.services.slice(0, 8).forEach((s) => {
        const sends = s.sends?.length ?? 0;
        const receives = s.receives?.length ?? 0;
        log(`   - ${s.name} (sends: ${sends}, receives: ${receives})`);
      });
      if (eventData.services.length > 8) {
        log(`   ... and ${eventData.services.length - 8} more`);
      }
    }

    if (eventData.domains.length > 0) {
      log('\nDomains:');
      eventData.domains.forEach((d) =>
        log(`   - ${d.name} (${d.services?.length ?? 0} services)`),
      );
    }

    log('\nNext steps:');
    log(`  1. cd ${ecDir}`);
    log('  2. npm install -D @eventcatalog/eventcatalog');
    log('  3. npx eventcatalog dev');
    log('  4. Open http://localhost:3000');
  } catch (error) {
    if (!silent) failSpinner('EventCatalog generation failed');

    const msg = error instanceof Error ? error.message : String(error);
    const isConnectionError =
      msg.includes('ECONNRESET') ||
      msg.includes('ENOTFOUND') ||
      msg.includes('Connection error') ||
      msg.includes('fetch failed');
    const isAuthError =
      msg.includes('401') || msg.includes('403') || msg.includes('Unauthorized');

    console.error('\n[ERROR] Error generating EventCatalog:');

    if (isConnectionError) {
      console.error('Network connection failed. Check that:');
      console.error('  - You have internet access');
      console.error('  - The AI provider API is reachable');
      console.error('  - No firewall or proxy is blocking the connection');
      console.error(`\nProvider: ${config.provider} | Model: ${config.model}`);
    } else if (isAuthError) {
      console.error('Authentication failed. Check that:');
      console.error('  - Your API key is correct');
      console.error('  - The API key has sufficient credits/quota');
      console.error('  - You are using the right provider (--provider flag)');
    } else {
      console.error(msg);
    }

    throw error;
  }
}
