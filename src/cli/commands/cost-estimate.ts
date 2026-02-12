import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { loadConfig, type CLIFlags } from '../../config/config.loader.js';
import { scanCodebase } from '../../core/scanner.js';
import { readCache } from '../../core/cache.js';
import { diffFiles } from '../../core/differ.js';
import { estimateTokens, estimateCost } from '../../utils/token.utils.js';

export async function costEstimateCommand(options: CLIFlags): Promise<void> {
  const projectRoot = process.cwd();
  const config = await loadConfig(projectRoot, options);
  const outputDir = join(projectRoot, config.outputDir);

  console.log('\n💰  Cost Estimate\n');

  const scanResult = await scanCodebase(projectRoot, config);
  const cache = await readCache(outputDir);
  const diff = await diffFiles(scanResult.files, cache);

  const filesToProcess = options.full
    ? scanResult.files
    : [...diff.changed, ...diff.added];

  let totalContent = '';
  for (const file of filesToProcess) {
    try {
      const content = await readFile(file.path, 'utf-8');
      totalContent += content;
    } catch {
      // skip unreadable files
    }
  }

  const tokens = estimateTokens(totalContent);
  const cost = estimateCost(tokens, config.provider);

  console.log(`   Provider: ${config.provider}`);
  console.log(`   Model: ${config.model}`);
  console.log(`   Files to process: ${filesToProcess.length}`);
  console.log(`   Estimated input tokens: ${tokens.toLocaleString()}`);
  console.log(`   Estimated output tokens: ${Math.ceil(tokens * 0.5).toLocaleString()}`);
  console.log('');
  console.log(`   Estimated input cost:  $${cost.inputCost.toFixed(4)}`);
  console.log(`   Estimated output cost: $${cost.outputCost.toFixed(4)}`);
  console.log(`   Estimated total cost:  $${cost.totalEstimate.toFixed(4)}`);
  console.log('');
  console.log('   Note: Actual costs may vary. Multiple API calls are made for different doc types.\n');
}
