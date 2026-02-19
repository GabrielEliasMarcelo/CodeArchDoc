import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { writeFile as writeFileAsync } from 'node:fs/promises';
import yaml from 'js-yaml';
import { runInitWizard } from '../ui/prompts.js';
import { startSpinner, succeedSpinner, failSpinner } from '../ui/spinner.js';

const DEFAULT_MODELS: Record<string, string> = {
  claude: 'claude-sonnet-4-5-20250929',
  openai: 'gpt-4o-mini',
  deepseek: 'deepseek-chat',
  gemini: 'gemini-2.5-flash',
};

export async function initCommand(options: { provider?: string }): Promise<void> {
  const projectRoot = process.cwd();
  const configPath = join(projectRoot, '.codearchdoc.yml');

  if (existsSync(configPath)) {
    console.log('[WARN] .codearchdoc.yml already exists. Use "codearchdoc config set" to update settings.');
    return;
  }

  console.log('\nCodeArchDoc Setup Wizard\n');

  const answers = await runInitWizard();

  const config = {
    provider: answers.provider,
    apiKey: '${CODEARCHDOC_API_KEY}',
    model: DEFAULT_MODELS[answers.provider] ?? 'claude-sonnet-4-5-20250929',
    diagramFormat: answers.diagramFormat,
    language: answers.language,
    outputDir: 'docs',
    maxTokens: 100_000,
    timeout: 60_000,
    retries: 3,
    maxFileSize: '500KB',
    ignore: ['node_modules', 'dist', '.git'],
  };

  startSpinner('Creating configuration...');

  try {
    const yamlContent = yaml.dump(config, { lineWidth: -1 });
    await writeFileAsync(configPath, yamlContent, 'utf-8');
    succeedSpinner('.codearchdoc.yml created');

    // Create .env if it doesn't exist
    const envPath = join(projectRoot, '.env');
    if (!existsSync(envPath)) {
      await writeFileAsync(envPath, `CODEARCHDOC_API_KEY=${answers.apiKey}\n`, 'utf-8');
      succeedSpinner('.env created with API key');
    } else {
      console.log('\nAdd this to your .env file:');
      console.log(`   CODEARCHDOC_API_KEY=${answers.apiKey}`);
    }

    console.log('\n[OK] Setup complete! Run "codearchdoc generate" to generate documentation.\n');
  } catch (error) {
    failSpinner('Failed to create configuration');
    throw error;
  }
}
