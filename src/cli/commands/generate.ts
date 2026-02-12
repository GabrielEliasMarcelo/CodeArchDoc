import { join, dirname } from 'node:path';
import { loadConfig, type CLIFlags } from '../../config/config.loader.js';
import { scanCodebase } from '../../core/scanner.js';
import { readCache, writeCache, type CacheData } from '../../core/cache.js';
import { diffFiles, buildHashMap } from '../../core/differ.js';
import { chunkFiles, type Chunk } from '../../core/chunker.js';
import { assembleDocument, writeDocSection, writeDocFile } from '../../core/assembler.js';
import { createProvider } from '../../providers/provider.factory.js';
import type { AIProvider } from '../../providers/provider.interface.js';
import { formatFileTree, readTextFile } from '../../utils/file.utils.js';
import { estimateTokens } from '../../utils/token.utils.js';
import { startSpinner, succeedSpinner, failSpinner, updateSpinner } from '../ui/spinner.js';

import { c4ContextPrompt } from '../../prompts/c4-context.prompt.js';
import { c4ContainerPrompt } from '../../prompts/c4-container.prompt.js';
import { c4ComponentPrompt } from '../../prompts/c4-component.prompt.js';
import { c4CodePrompt } from '../../prompts/c4-code.prompt.js';
import { classDiagramPrompt } from '../../prompts/class-diagram.prompt.js';
import { modulePrompt } from '../../prompts/module.prompt.js';
import { glossaryPrompt } from '../../prompts/glossary.prompt.js';
import type { FileEntry } from '../../utils/file.utils.js';

interface GenerateOptions extends CLIFlags {
  full?: boolean;
  only?: string;
  silent?: boolean;
}

export async function generateCommand(options: GenerateOptions): Promise<void> {
  const projectRoot = process.cwd();
  const config = await loadConfig(projectRoot, options);
  const outputDir = join(projectRoot, config.outputDir);
  const silent = options.silent ?? false;

  function log(msg: string): void {
    if (!silent) console.log(msg);
  }

  // Step 1: Scan
  if (!silent) startSpinner('Scanning codebase...');
  const scanResult = await scanCodebase(projectRoot, config);
  if (!silent) succeedSpinner(`Scanned ${scanResult.files.length} files`);

  if (scanResult.files.length === 0) {
    log('\n⚠  No files found. Check your ignore patterns in .codearchdoc.yml');
    return;
  }

  // Step 2: Diff
  let filesToProcess: FileEntry[];
  if (options.full) {
    filesToProcess = scanResult.files;
    log('📋  Full regeneration mode — processing all files');
  } else {
    if (!silent) startSpinner('Analyzing changes...');
    const cache = await readCache(outputDir);
    const diff = await diffFiles(scanResult.files, cache);
    filesToProcess = [...diff.changed, ...diff.added];
    if (!silent) succeedSpinner(
      `Found ${diff.changed.length} changed, ${diff.added.length} new, ${diff.removed.length} removed files`,
    );

    if (filesToProcess.length === 0) {
      log('\n✅  Documentation is up to date. Use --full to force regeneration.');
      return;
    }
  }

  // Step 3: Create provider
  const provider = createProvider(config);
  log(`\n🤖  Using ${config.provider} (${config.model})`);

  // Step 4: Chunk
  if (!silent) startSpinner('Preparing chunks...');
  const chunks = await chunkFiles(filesToProcess);
  if (!silent) succeedSpinner(`Created ${chunks.length} chunks`);

  // Prepare context
  const projectTree = formatFileTree(scanResult.files);

  // Build combined context from all files for high-level views
  let fullContext = '';
  for (const chunk of chunks) {
    fullContext += chunk.content;
  }

  // Determine what to generate
  const only = options.only;
  const generateAll = !only;

  // Step 5: AI Analysis + Assembly
  try {
    if (generateAll || only === 'c4') {
      await generateC4Docs(provider, projectTree, fullContext, outputDir, config.language, silent);
    }

    if (generateAll || only === 'classes') {
      await generateClassDiagram(provider, fullContext, outputDir, config.language, silent);
    }

    if (generateAll || only === 'modules') {
      await generateModuleDocs(provider, chunks, outputDir, config.language, silent);
    }

    if (generateAll) {
      await generateGlossary(provider, fullContext, projectTree, outputDir, config.language, silent);
    }
  } catch (error) {
    if (!silent) failSpinner('AI analysis failed');
    if (error instanceof Error) {
      console.error(`\n❌  Error: ${error.message}`);
      if (error.message.includes('401') || error.message.includes('auth')) {
        console.error('   Check your API key. Set CODEARCHDOC_API_KEY or use --api-key flag.');
      }
    }
    throw error;
  }

  // Step 6: Update cache
  if (!silent) startSpinner('Updating cache...');
  const hashMap = await buildHashMap(scanResult.files);
  const newCache: CacheData = {
    version: '1.0.0',
    lastRun: new Date().toISOString(),
    files: hashMap,
  };
  await writeCache(outputDir, newCache);
  if (!silent) succeedSpinner('Cache updated');

  log(`\n✅  Documentation generated in ${config.outputDir}/`);
}

async function analyzeWithRetry(
  provider: AIProvider,
  prompt: string,
  context: string,
  retries: number = 3,
): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await provider.analyze(prompt, context);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < retries - 1) {
        const delay = Math.pow(2, attempt + 1) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

async function generateC4Docs(
  provider: AIProvider,
  projectTree: string,
  codeContext: string,
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  const steps = [
    { name: 'C4 Context', prompt: c4ContextPrompt(projectTree, codeContext, language), file: 'c4-context' },
    { name: 'C4 Container', prompt: c4ContainerPrompt(projectTree, codeContext, language), file: 'c4-container' },
    { name: 'C4 Component', prompt: c4ComponentPrompt(codeContext, language), file: 'c4-component' },
    { name: 'C4 Code', prompt: c4CodePrompt(codeContext, language), file: 'c4-code' },
  ];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]!;
    if (!silent) startSpinner(`Generating ${step.name} (${i + 1}/${steps.length})...`);

    const response = await analyzeWithRetry(provider, step.prompt, '');
    const doc = assembleDocument(step.name, response);
    await writeDocSection(outputDir, 'architecture', { ...doc, filename: `${step.file}.md` });

    if (!silent) succeedSpinner(`${step.name} generated`);
  }
}

async function generateClassDiagram(
  provider: AIProvider,
  codeContext: string,
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  if (!silent) startSpinner('Generating class diagram...');

  const prompt = classDiagramPrompt(codeContext, language);
  const response = await analyzeWithRetry(provider, prompt, '');
  await writeDocFile(outputDir, 'diagrams/class-diagram.md', 'Class Diagram', response);

  if (!silent) succeedSpinner('Class diagram generated');
}

async function generateModuleDocs(
  provider: AIProvider,
  chunks: Chunk[],
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    const moduleName = chunk.id.replace(/-(chunk-)?\d+$/, '') || 'root';

    if (!silent) startSpinner(`Generating module docs: ${moduleName} (${i + 1}/${chunks.length})...`);

    const prompt = modulePrompt(moduleName, chunk.content, language);
    const response = await analyzeWithRetry(provider, prompt, '');
    const safeFilename = moduleName.replace(/[/\\]/g, '-').replace(/[^a-z0-9-]/gi, '') + '.md';
    await writeDocFile(outputDir, `modules/${safeFilename}`, `Module: ${moduleName}`, response);

    if (!silent) succeedSpinner(`Module ${moduleName} documented`);
  }
}

async function generateGlossary(
  provider: AIProvider,
  codeContext: string,
  projectTree: string,
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  if (!silent) startSpinner('Generating glossary...');

  const prompt = glossaryPrompt(codeContext, projectTree, language);
  const response = await analyzeWithRetry(provider, prompt, '');
  await writeDocFile(outputDir, 'glossary.md', 'Technical Glossary', response);

  if (!silent) succeedSpinner('Glossary generated');
}
