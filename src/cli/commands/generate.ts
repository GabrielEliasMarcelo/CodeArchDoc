import { join } from 'node:path';
import { loadConfig, type CLIFlags } from '../../config/config.loader.js';
import { scanCodebase } from '../../core/scanner.js';
import { readCache, writeCache, type CacheData } from '../../core/cache.js';
import { diffFiles, buildHashMap } from '../../core/differ.js';
import { chunkFiles, type Chunk } from '../../core/chunker.js';
import { assembleDocument, writeDocSection, writeDocFile } from '../../core/assembler.js';
import { createProvider } from '../../providers/provider.factory.js';
import type { AIProvider } from '../../providers/provider.interface.js';
import { createDiagramGenerator } from '../../diagrams/diagram.factory.js';
import type { DiagramGenerator } from '../../diagrams/diagram.interface.js';
import { formatFileTree } from '../../utils/file.utils.js';
import { buildCompactContext } from '../../utils/token.utils.js';
import { startSpinner, succeedSpinner, failSpinner } from '../ui/spinner.js';

import { c4ContextContainerPrompt, c4ComponentCodePrompt } from '../../prompts/c4-combined.prompt.js';
import { classDiagramInstructions } from '../../prompts/class-diagram.prompt.js';
import { blockDiagramPrompt } from '../../prompts/block-diagram.prompt.js';
import { moduleOverviewPrompt } from '../../prompts/module.prompt.js';
import { glossaryPrompt } from '../../prompts/glossary.prompt.js';
import type { FileEntry } from '../../utils/file.utils.js';

interface GenerateOptions extends CLIFlags {
  full?: boolean;
  only?: string;
  silent?: boolean;
}

interface StepError {
  step: string;
  error: string;
  timestamp: string;
  details?: Record<string, unknown>;
}

interface GenerationReport {
  success: boolean;
  completedSteps: string[];
  failedSteps: StepError[];
  totalSteps: number;
  startTime: string;
  endTime: string;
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
    log('\n[WARN] No files found. Check your ignore patterns in .codearchdoc.yml');
    return;
  }

  // Step 2: Diff
  let filesToProcess: FileEntry[];
  if (options.full) {
    filesToProcess = scanResult.files;
    log('Full regeneration mode — processing all files');
  } else {
    if (!silent) startSpinner('Analyzing changes...');
    const cache = await readCache(outputDir);
    const diff = await diffFiles(scanResult.files, cache);
    filesToProcess = [...diff.changed, ...diff.added];
    if (!silent) succeedSpinner(
      `Found ${diff.changed.length} changed, ${diff.added.length} new, ${diff.removed.length} removed files`,
    );

    if (filesToProcess.length === 0) {
      log('\n[OK] Documentation is up to date. Use --full to force regeneration.');
      return;
    }
  }

  // Step 3: Create provider and diagram generator
  const provider = createProvider(config);
  const diagramGenerator = createDiagramGenerator(config.diagramFormat);
  log(`\nUsing ${config.provider} (${config.model})`);
  log(`Diagram format: ${config.diagramFormat}`);

  // Step 4: Chunk
  if (!silent) startSpinner('Preparing chunks...');
  const chunks = await chunkFiles(filesToProcess);
  if (!silent) succeedSpinner(`Created ${chunks.length} chunks`);

  // Prepare context
  const projectTree = formatFileTree(scanResult.files);

  // Build lightweight summary for high-level diagrams (structural signatures, not full content)
  // Budget: leave room for the prompt template (~2K tokens) + safety margin
  const maxInputTokens = provider.getMaxInputTokens();
  const contextBudget = Math.floor(maxInputTokens * 0.7); // 70% for context, 30% for prompt+output
  const lightweightContext = buildLightweightContext(chunks, contextBudget);

  // Determine what to generate
  const only = options.only;
  const generateAll = !only;

  // Step 5: AI Analysis + Assembly with fallback
  const report: GenerationReport = {
    success: true,
    completedSteps: [],
    failedSteps: [],
    totalSteps: 0,
    startTime: new Date().toISOString(),
    endTime: '',
  };

  const tasks = [
    {
      name: 'C4 Diagrams',
      condition: generateAll || only === 'c4',
      fn: () => generateC4Docs(provider, diagramGenerator, projectTree, lightweightContext, outputDir, config.language, silent),
    },
    {
      name: 'Class Diagram',
      condition: generateAll || only === 'classes',
      fn: () => generateClassDiagram(provider, diagramGenerator, lightweightContext, outputDir, config.language, silent),
    },
    {
      name: 'Block Diagram',
      condition: generateAll || only === 'blocks',
      fn: () => generateBlockDiagram(provider, diagramGenerator, projectTree, lightweightContext, outputDir, config.language, silent),
    },
    {
      name: 'Module Documentation',
      condition: generateAll || only === 'modules',
      fn: () => generateModuleDocs(provider, lightweightContext, outputDir, config.language, silent),
    },
    {
      name: 'Glossary',
      condition: generateAll,
      fn: () => generateGlossary(provider, lightweightContext, projectTree, outputDir, config.language, silent),
    },
  ];

  const activeTasks = tasks.filter((t) => t.condition);
  report.totalSteps = activeTasks.length;

  for (const task of activeTasks) {
    try {
      await task.fn();
      report.completedSteps.push(task.name);
    } catch (error) {
      if (!silent) failSpinner(`${task.name} failed`);

      const stepError: StepError = {
        step: task.name,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
        details: error instanceof Error ? {
          name: error.name,
          stack: error.stack,
        } : undefined,
      };

      report.failedSteps.push(stepError);

      // Log individual error but continue
      if (!silent) {
        console.error(`\n[WARN] ${task.name} failed: ${stepError.error}`);
        if (error instanceof Error) {
          if (error.message.includes('401') || error.message.includes('auth')) {
            console.error('   Check your API key. Set CODEARCHDOC_API_KEY or use --api-key flag.');
          } else if (error.message.includes('429')) {
            console.error('   Rate limit exceeded. Try again in a few moments.');
          } else if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
            console.error('   Request timed out. The model might be overloaded.');
          }
        }
        console.log(`   Continuing with next step...\n`);
      }
    }
  }

  report.endTime = new Date().toISOString();
  report.success = report.failedSteps.length === 0;

  // Generate error report if any step failed
  if (report.failedSteps.length > 0) {
    await generateErrorReport(report, outputDir);

    if (!silent) {
      const successRate = ((report.completedSteps.length / report.totalSteps) * 100).toFixed(0);
      console.log(`\n[WARN] Generation completed with errors:`);
      console.log(`   Completed: ${report.completedSteps.length}/${report.totalSteps} (${successRate}%)`);
      console.log(`   Failed: ${report.failedSteps.length}`);
      console.log(`\n   Detailed error report saved to: ${config.outputDir}/error-report.md`);
    }

    // If ALL steps failed, throw error
    if (report.completedSteps.length === 0) {
      throw new Error('All generation steps failed. Check error-report.md for details.');
    }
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

  log(`\n[OK] Documentation generated in ${config.outputDir}/`);
}

function buildLightweightContext(chunks: Chunk[], maxTokens?: number): string {
  // Use structural summaries (exports, class/interface/function signatures)
  // instead of just file names — much more useful for architecture analysis
  const compact = buildCompactContext(chunks, maxTokens);
  return compact;
}

async function analyzeWithRetry(
  provider: AIProvider,
  prompt: string,
  context: string,
  retries: number = 3,
  stepName?: string,
): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await provider.analyze(prompt, context);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      const errorMsg = lastError.message.toLowerCase();

      // Categorize error types
      const isNetworkError = errorMsg.includes('econnreset')
        || errorMsg.includes('connection')
        || errorMsg.includes('etimedout')
        || errorMsg.includes('network');

      const isAuthError = errorMsg.includes('401')
        || errorMsg.includes('403')
        || errorMsg.includes('auth')
        || errorMsg.includes('unauthorized');

      const isRateLimitError = errorMsg.includes('429')
        || errorMsg.includes('rate limit')
        || errorMsg.includes('quota');

      const isTimeoutError = errorMsg.includes('timeout')
        || errorMsg.includes('timed out');

      // Don't retry auth errors
      if (isAuthError) {
        throw new Error(`Authentication failed: ${lastError.message}`);
      }

      if (attempt < retries - 1) {
        const delay = isRateLimitError
          ? Math.pow(2, attempt + 2) * 1000 // Longer delay for rate limits
          : Math.pow(2, attempt + 1) * 1000;

        const stepInfo = stepName ? ` [${stepName}]` : '';
        console.log(`\n[WARN] Attempt ${attempt + 1}/${retries} failed${stepInfo}`);
        console.log(`   Error: ${lastError.message}`);
        console.log(`   Retrying in ${delay / 1000}s...\n`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        // Final attempt failed - provide diagnostic info
        console.log(`\n[ERROR] All ${retries} attempts failed${stepName ? ` for ${stepName}` : ''}`);

        if (isNetworkError) {
          console.log(`\nNetwork error detected. Possible causes:`);
          console.log(`   - Corporate firewall/proxy blocking API access`);
          console.log(`   - VPN interference`);
          console.log(`   - Request payload too large for network`);
          console.log(`   - Provider API experiencing connectivity issues`);
        } else if (isRateLimitError) {
          console.log(`\nRate limit exceeded. Try:`);
          console.log(`   - Wait a few minutes before retrying`);
          console.log(`   - Use --only flag to process fewer sections`);
          console.log(`   - Consider switching to a different provider`);
        } else if (isTimeoutError) {
          console.log(`\nRequest timed out. Try:`);
          console.log(`   - Reduce codebase size with .codearchdoc-ignore`);
          console.log(`   - Process in smaller batches`);
          console.log(`   - The provider might be experiencing high load`);
        }
      }
    }
  }

  throw lastError;
}

async function generateC4Docs(
  provider: AIProvider,
  diagramGenerator: DiagramGenerator,
  projectTree: string,
  codeContext: string,
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  const errors: string[] = [];
  let successCount = 0;
  const ext = diagramGenerator.fileExtension;

  // Combined request 1: Context + Container (2 diagrams in 1 API call)
  try {
    if (!silent) startSpinner('Generating C4 Context + Container (1/2)...');

    const prompt = c4ContextContainerPrompt(projectTree, codeContext, language, diagramGenerator);
    const response = await analyzeWithRetry(provider, prompt, '', 3, 'C4 Context+Container');

    // Split the combined response into individual documents
    const contextMatch = response.match(/---BEGIN_C4_CONTEXT---([\s\S]*?)---END_C4_CONTEXT---/);
    const containerMatch = response.match(/---BEGIN_C4_CONTAINER---([\s\S]*?)---END_C4_CONTAINER---/);

    if (contextMatch?.[1]) {
      const doc = assembleDocument('C4 Context', contextMatch[1].trim());
      await writeDocSection(outputDir, 'architecture', { ...doc, filename: `c4-context${ext}` });
      successCount++;
    } else {
      // Fallback: save the whole response as context
      const doc = assembleDocument('C4 Context', response);
      await writeDocSection(outputDir, 'architecture', { ...doc, filename: `c4-context${ext}` });
      successCount++;
    }

    if (containerMatch?.[1]) {
      const doc = assembleDocument('C4 Container', containerMatch[1].trim());
      await writeDocSection(outputDir, 'architecture', { ...doc, filename: `c4-container${ext}` });
      successCount++;
    }

    if (!silent) succeedSpinner('C4 Context + Container generated');
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    errors.push(`C4 Context+Container: ${errorMsg}`);
    if (!silent) {
      failSpinner('C4 Context + Container failed');
      console.log(`   Continuing with next C4 level...\n`);
    }
  }

  // Combined request 2: Component + Code (2 diagrams in 1 API call)
  try {
    if (!silent) startSpinner('Generating C4 Component + Code (2/2)...');

    const prompt = c4ComponentCodePrompt(codeContext, language, diagramGenerator);
    const response = await analyzeWithRetry(provider, prompt, '', 3, 'C4 Component+Code');

    const componentMatch = response.match(/---BEGIN_C4_COMPONENT---([\s\S]*?)---END_C4_COMPONENT---/);
    const codeMatch = response.match(/---BEGIN_C4_CODE---([\s\S]*?)---END_C4_CODE---/);

    if (componentMatch?.[1]) {
      const doc = assembleDocument('C4 Component', componentMatch[1].trim());
      await writeDocSection(outputDir, 'architecture', { ...doc, filename: `c4-component${ext}` });
      successCount++;
    } else {
      const doc = assembleDocument('C4 Component', response);
      await writeDocSection(outputDir, 'architecture', { ...doc, filename: `c4-component${ext}` });
      successCount++;
    }

    if (codeMatch?.[1]) {
      const doc = assembleDocument('C4 Code', codeMatch[1].trim());
      await writeDocSection(outputDir, 'architecture', { ...doc, filename: `c4-code${ext}` });
      successCount++;
    }

    if (!silent) succeedSpinner('C4 Component + Code generated');
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    errors.push(`C4 Component+Code: ${errorMsg}`);
    if (!silent) {
      failSpinner('C4 Component + Code failed');
      console.log(`   Continuing...\n`);
    }
  }

  if (successCount === 0) {
    throw new Error(`All C4 diagram generation failed:\n${errors.join('\n')}`);
  } else if (errors.length > 0) {
    console.log(`[WARN] Some C4 diagrams failed, but ${successCount} succeeded`);
  }
}

async function generateClassDiagram(
  provider: AIProvider,
  diagramGenerator: DiagramGenerator,
  codeContext: string,
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  if (!silent) startSpinner('Generating class diagram...');

  const ext = diagramGenerator.fileExtension;
  // Single request: use the already-budgeted lightweight context
  const instructions = classDiagramInstructions(language, diagramGenerator);
  const response = await analyzeWithRetry(provider, instructions, `## Source Code:\n${codeContext}`, 3, 'Class Diagram');
  await writeDocFile(outputDir, `diagrams/class-diagram${ext}`, 'Class Diagram', response);

  if (!silent) succeedSpinner('Class diagram generated');
}

async function generateBlockDiagram(
  provider: AIProvider,
  diagramGenerator: DiagramGenerator,
  projectTree: string,
  codeContext: string,
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  if (!silent) startSpinner('Generating block diagram...');

  const ext = diagramGenerator.fileExtension;
  const prompt = blockDiagramPrompt(projectTree, codeContext, language, diagramGenerator);
  const response = await analyzeWithRetry(provider, prompt, '', 3, 'Block Diagram');
  await writeDocFile(outputDir, `diagrams/block-diagram${ext}`, 'Block Diagram', response);

  if (!silent) succeedSpinner('Block diagram generated');
}

async function generateModuleDocs(
  provider: AIProvider,
  codeContext: string,
  outputDir: string,
  language: string,
  silent: boolean,
): Promise<void> {
  if (!silent) startSpinner('Generating module overview...');

  // Single request: generate one overview document for all modules
  const prompt = moduleOverviewPrompt(language);
  const response = await analyzeWithRetry(provider, prompt, `## Project Structure:\n${codeContext}`, 3, 'Module Overview');
  await writeDocFile(outputDir, 'modules/overview.md', 'Module Overview', response);

  if (!silent) succeedSpinner('Module overview generated');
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

  // Pass code context separately so the provider can truncate if needed
  const prompt = glossaryPrompt('', projectTree, language);
  const response = await analyzeWithRetry(provider, prompt, codeContext, 3, 'Glossary');
  await writeDocFile(outputDir, 'glossary.md', 'Technical Glossary', response);

  if (!silent) succeedSpinner('Glossary generated');
}

function categorizeError(error: string): {
  category: string;
  icon: string;
  solutions: string[];
} {
  const errorLower = error.toLowerCase();

  if (errorLower.includes('401') || errorLower.includes('403') || errorLower.includes('auth') || errorLower.includes('unauthorized')) {
    return {
      category: 'Authentication Error',
      icon: '[AUTH]',
      solutions: [
        'Verify your API key is correctly set in environment variables',
        'Check if the API key has the necessary permissions',
        'Ensure the API key hasn\'t expired',
        'Try setting the key directly with --api-key flag',
        'Verify the provider name matches your API key (claude/openai/deepseek/gemini)',
      ],
    };
  }

  if (errorLower.includes('429') || errorLower.includes('rate limit') || errorLower.includes('quota')) {
    return {
      category: 'Rate Limit Error',
      icon: '[RATE]',
      solutions: [
        'Wait a few minutes before retrying',
        'Consider using a different provider with higher rate limits',
        'Use the --only flag to process specific sections',
        'Process documentation in smaller batches',
        'Check your API usage dashboard for quota information',
      ],
    };
  }

  if (errorLower.includes('timeout') || errorLower.includes('etimedout') || errorLower.includes('timed out')) {
    return {
      category: 'Timeout Error',
      icon: '[TIMEOUT]',
      solutions: [
        'The model might be overloaded, try again later',
        'Reduce the size of your codebase using .codearchdoc-ignore',
        'Process fewer files at once',
        'Try a different model that might be faster',
        'Check if the provider API status page shows any issues',
      ],
    };
  }

  if (errorLower.includes('econnreset') || errorLower.includes('econnrefused') || errorLower.includes('network') || errorLower.includes('connection')) {
    return {
      category: 'Network/Connection Error',
      icon: '[NET]',
      solutions: [
        'Check your internet connection',
        'Verify if a firewall/proxy is blocking API access',
        'Try disabling VPN if active',
        'The request payload might be too large for your network',
        'Check if you need to configure proxy settings',
        'Ensure the provider\'s API endpoint is accessible from your network',
      ],
    };
  }

  if (errorLower.includes('token') || errorLower.includes('context') || errorLower.includes('too large') || errorLower.includes('payload')) {
    return {
      category: 'Context/Token Limit Error',
      icon: '[LIMIT]',
      solutions: [
        'Reduce the number of files being processed',
        'Add more patterns to .codearchdoc-ignore',
        'Process documentation in smaller batches using --only flag',
        'Consider excluding large auto-generated files',
        'Try a model with a larger context window',
      ],
    };
  }

  if (errorLower.includes('500') || errorLower.includes('502') || errorLower.includes('503') || errorLower.includes('504')) {
    return {
      category: 'Provider API Error',
      icon: '[API]',
      solutions: [
        'The provider API is experiencing issues',
        'Check the provider\'s status page',
        'Try again in a few minutes',
        'Consider using a different provider temporarily',
        'Report persistent issues to the provider',
      ],
    };
  }

  return {
    category: 'Unknown Error',
    icon: '[?]',
    solutions: [
      'Check the full error message above for specific details',
      'Verify your configuration in .codearchdoc.yml',
      'Try running with --full flag to regenerate everything',
      'Check if the provider API is experiencing issues',
      'Ensure all dependencies are properly installed',
      'Try with --verbose flag for more detailed logging',
    ],
  };
}

async function generateErrorReport(report: GenerationReport, outputDir: string): Promise<void> {
  const duration = new Date(report.endTime).getTime() - new Date(report.startTime).getTime();
  const durationSec = (duration / 1000).toFixed(2);

  let content = `# CodeArchDoc - Generation Error Report\n\n`;
  content += `**Generated:** ${new Date().toLocaleString()}\n`;
  content += `**Duration:** ${durationSec}s\n`;
  content += `**Start Time:** ${new Date(report.startTime).toLocaleString()}\n`;
  content += `**End Time:** ${new Date(report.endTime).toLocaleString()}\n\n`;
  content += `---\n\n`;

  content += `## Summary\n\n`;
  const successRate = ((report.completedSteps.length / report.totalSteps) * 100).toFixed(0);
  const failureRate = ((report.failedSteps.length / report.totalSteps) * 100).toFixed(0);

  content += `| Metric | Value |\n`;
  content += `|--------|-------|\n`;
  content += `| Status | ${report.success ? 'Success' : 'Partial Failure'} |\n`;
  content += `| Total Steps | ${report.totalSteps} |\n`;
  content += `| Completed | ${report.completedSteps.length} (${successRate}%) |\n`;
  content += `| Failed | ${report.failedSteps.length} (${failureRate}%) |\n`;
  content += `| Success Rate | ${successRate}% |\n\n`;

  if (report.completedSteps.length > 0) {
    content += `## Completed Steps\n\n`;
    for (const step of report.completedSteps) {
      content += `- [x] ${step}\n`;
    }
    content += `\n`;
  }

  if (report.failedSteps.length > 0) {
    content += `## Failed Steps (${report.failedSteps.length})\n\n`;

    // Group errors by category
    const errorsByCategory = new Map<string, StepError[]>();
    for (const stepError of report.failedSteps) {
      const { category } = categorizeError(stepError.error);
      if (!errorsByCategory.has(category)) {
        errorsByCategory.set(category, []);
      }
      errorsByCategory.get(category)!.push(stepError);
    }

    content += `### Error Categories\n\n`;
    for (const [category, errors] of errorsByCategory) {
      const { icon } = categorizeError(errors[0]!.error);
      content += `- ${icon} **${category}**: ${errors.length} error(s)\n`;
    }
    content += `\n---\n\n`;

    for (const stepError of report.failedSteps) {
      const { category, icon, solutions } = categorizeError(stepError.error);

      content += `### ${icon} ${stepError.step}\n\n`;
      content += `**Category:** ${category}\n\n`;
      content += `**Time:** ${new Date(stepError.timestamp).toLocaleString()}\n\n`;
      content += `**Error Message:**\n\`\`\`\n${stepError.error}\n\`\`\`\n\n`;

      content += `**Recommended Solutions:**\n\n`;
      for (const solution of solutions) {
        content += `- ${solution}\n`;
      }
      content += `\n`;

      if (stepError.details?.stack) {
        content += `<details>\n<summary>Full Stack Trace</summary>\n\n\`\`\`\n${stepError.details.stack}\n\`\`\`\n</details>\n\n`;
      }

      content += `---\n\n`;
    }
  }

  content += `## Next Steps\n\n`;

  if (report.failedSteps.length === report.totalSteps) {
    content += `### Critical: All Steps Failed\n\n`;
    content += `This indicates a fundamental issue that needs immediate attention:\n\n`;
    content += `1. **Verify API Credentials**\n`;
    content += `   \`\`\`bash\n`;
    content += `   # Check if your API key is set\n`;
    content += `   echo $CODEARCHDOC_API_KEY\n`;
    content += `   \`\`\`\n\n`;
    content += `2. **Test Provider Connection**\n`;
    content += `   - Try a simple API call directly to the provider\n`;
    content += `   - Check the provider's status page\n\n`;
    content += `3. **Network Diagnostics**\n`;
    content += `   - Verify internet connectivity\n`;
    content += `   - Check firewall/proxy settings\n`;
    content += `   - Test from a different network if possible\n\n`;
    content += `4. **Try Alternative Provider**\n`;
    content += `   \`\`\`bash\n`;
    content += `   npx codearchdoc generate --provider openai\n`;
    content += `   npx codearchdoc generate --provider deepseek\n`;
    content += `   npx codearchdoc generate --provider gemini\n`;
    content += `   \`\`\`\n\n`;
  } else if (report.failedSteps.length > 0) {
    content += `### Partial Success - Recovery Options\n\n`;
    content += `Good news: ${report.completedSteps.length} step(s) completed successfully!\n\n`;
    content += `**Option 1: Retry Failed Steps Only**\n\`\`\`bash\n`;

    const uniqueFlags = new Set<string>();
    for (const stepError of report.failedSteps) {
      const onlyFlag = stepError.step.toLowerCase().includes('c4')
        ? 'c4'
        : stepError.step.toLowerCase().includes('class')
        ? 'classes'
        : stepError.step.toLowerCase().includes('module')
        ? 'modules'
        : '';
      if (onlyFlag) uniqueFlags.add(onlyFlag);
    }

    for (const flag of uniqueFlags) {
      content += `npx codearchdoc generate --only ${flag}\n`;
    }
    content += `\`\`\`\n\n`;

    content += `**Option 2: Full Regeneration**\n\`\`\`bash\n`;
    content += `npx codearchdoc generate --full\n`;
    content += `\`\`\`\n\n`;

    content += `**Option 3: Review What Succeeded**\n`;
    content += `Check the generated files in your output directory for the completed sections.\n\n`;
  }

  content += `## Additional Resources\n\n`;
  content += `- **Documentation**: [README.md](../README.md)\n`;
  content += `- **Configuration**: Review your \`.codearchdoc.yml\` settings\n`;
  content += `- **Support**: Open an issue with this error report\n\n`;

  content += `## Diagnostic Information\n\n`;
  content += `If you need to report this issue, include the following:\n\n`;
  content += `\`\`\`json\n`;
  content += JSON.stringify(
    {
      totalSteps: report.totalSteps,
      completedSteps: report.completedSteps,
      failedSteps: report.failedSteps.map((e) => ({
        step: e.step,
        error: e.error.substring(0, 200),
        timestamp: e.timestamp,
      })),
      duration: `${durationSec}s`,
    },
    null,
    2,
  );
  content += `\n\`\`\`\n`;

  await writeDocFile(outputDir, 'error-report.md', 'Generation Error Report', content);
}
