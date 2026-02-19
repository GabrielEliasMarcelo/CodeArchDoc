import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import yaml from 'js-yaml';

export async function configCommand(action: string, args: string[]): Promise<void> {
  if (action !== 'set') {
    console.log('Usage: codearchdoc config set <key> <value>');
    return;
  }

  const [key, ...valueParts] = args;
  const value = valueParts.join(' ');

  if (!key || !value) {
    console.log('Usage: codearchdoc config set <key> <value>');
    return;
  }

  const projectRoot = process.cwd();
  const configPath = join(projectRoot, '.codearchdoc.yml');

  if (!existsSync(configPath)) {
    console.log('[ERROR] No .codearchdoc.yml found. Run "codearchdoc init" first.');
    return;
  }

  const raw = await readFile(configPath, 'utf-8');
  const config = (yaml.load(raw) as Record<string, unknown>) ?? {};

  // Parse value types
  let parsedValue: unknown = value;
  if (value === 'true') parsedValue = true;
  else if (value === 'false') parsedValue = false;
  else if (/^\d+$/.test(value)) parsedValue = parseInt(value, 10);

  config[key] = parsedValue;

  const yamlContent = yaml.dump(config, { lineWidth: -1 });
  await writeFile(configPath, yamlContent, 'utf-8');

  console.log(`[OK] Set ${key} = ${value}`);
}
