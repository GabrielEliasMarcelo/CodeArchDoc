import { join } from 'node:path';
import { loadConfig } from '../../config/config.loader.js';
import { scanCodebase } from '../../core/scanner.js';
import { readCache } from '../../core/cache.js';
import { diffFiles } from '../../core/differ.js';

export async function statusCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await loadConfig(projectRoot);
  const outputDir = join(projectRoot, config.outputDir);

  console.log('\nCodeArchDoc Status\n');
  console.log(`   Provider: ${config.provider}`);
  console.log(`   Model: ${config.model}`);
  console.log(`   Output: ${config.outputDir}/`);

  const scanResult = await scanCodebase(projectRoot, config);
  console.log(`   Files tracked: ${scanResult.files.length}`);

  const cache = await readCache(outputDir);

  if (!cache.lastRun) {
    console.log('\n   [WARN] No previous generation found. Run "codearchdoc generate" to start.\n');
    return;
  }

  console.log(`   Last run: ${cache.lastRun}`);

  const diff = await diffFiles(scanResult.files, cache);

  if (diff.changed.length === 0 && diff.added.length === 0 && diff.removed.length === 0) {
    console.log('\n   [OK] Documentation is up to date.\n');
    return;
  }

  console.log('\n   Changes detected:\n');

  if (diff.added.length > 0) {
    console.log(`   [+] New files (${diff.added.length}):`);
    for (const file of diff.added.slice(0, 10)) {
      console.log(`      ${file.relativePath}`);
    }
    if (diff.added.length > 10) {
      console.log(`      ... and ${diff.added.length - 10} more`);
    }
  }

  if (diff.changed.length > 0) {
    console.log(`   [~] Modified files (${diff.changed.length}):`);
    for (const file of diff.changed.slice(0, 10)) {
      console.log(`      ${file.relativePath}`);
    }
    if (diff.changed.length > 10) {
      console.log(`      ... and ${diff.changed.length - 10} more`);
    }
  }

  if (diff.removed.length > 0) {
    console.log(`   [-] Removed files (${diff.removed.length}):`);
    for (const file of diff.removed.slice(0, 10)) {
      console.log(`      ${file}`);
    }
    if (diff.removed.length > 10) {
      console.log(`      ... and ${diff.removed.length - 10} more`);
    }
  }

  console.log('\n   Run "codearchdoc generate" to update documentation.\n');
}
