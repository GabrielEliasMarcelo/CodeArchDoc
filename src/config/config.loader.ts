import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';

export interface Config {
  provider: 'claude' | 'openai' | 'deepseek' | 'gemini';
  apiKey: string;
  model: string;
  diagramFormat: 'mermaid' | 'plantuml' | 'drawio';
  language: string;
  outputDir: string;
  maxTokens: number;
  timeout: number;
  retries: number;
  maxFileSize: number;
  ignore: string[];
}

export interface CLIFlags {
  apiKey?: string;
  provider?: string;
  model?: string;
  outputDir?: string;
  full?: boolean;
  only?: string;
  silent?: boolean;
  format?: string;
}

const DEFAULT_CONFIG: Config = {
  provider: 'claude',
  apiKey: '',
  model: 'claude-sonnet-4-5-20250929',
  diagramFormat: 'mermaid',
  language: 'en-US',
  outputDir: 'docs',
  maxTokens: 100_000,
  timeout: 60_000,
  retries: 3,
  maxFileSize: 500 * 1024,
  ignore: ['node_modules', 'dist', '.git'],
};

const DEFAULT_MODELS: Record<string, string> = {
  claude: 'claude-sonnet-4-5-20250929',
  openai: 'gpt-4o-mini',
  deepseek: 'deepseek-chat',
  gemini: 'gemini-2.5-flash',
};

function resolveEnvVars(value: string): string {
  return value.replace(/\$\{([^}]+)\}/g, (_, varName: string) => {
    return process.env[varName] ?? '';
  });
}

function parseFileSize(size: string | number): number {
  if (typeof size === 'number') return size;
  const match = size.match(/^(\d+)\s*(KB|MB|GB)?$/i);
  if (!match) return 500 * 1024;
  const num = parseInt(match[1]!, 10);
  const unit = (match[2] ?? 'B').toUpperCase();
  const multipliers: Record<string, number> = {
    B: 1,
    KB: 1024,
    MB: 1024 * 1024,
    GB: 1024 * 1024 * 1024,
  };
  return num * (multipliers[unit] ?? 1);
}

export async function loadConfig(
  projectRoot: string,
  cliFlags: CLIFlags = {},
): Promise<Config> {
  const configPath = join(projectRoot, '.codearchdoc.yml');
  let fileConfig: Record<string, unknown> = {};

  if (existsSync(configPath)) {
    const raw = await readFile(configPath, 'utf-8');
    fileConfig = (yaml.load(raw) as Record<string, unknown>) ?? {};
  }

  const provider = (cliFlags.provider ?? fileConfig['provider'] ?? DEFAULT_CONFIG.provider) as Config['provider'];

  const rawApiKey = (
    cliFlags.apiKey
    ?? (typeof fileConfig['apiKey'] === 'string' ? resolveEnvVars(fileConfig['apiKey']) : '')
    ?? process.env.CODEARCHDOC_API_KEY
    ?? ''
  ).trim().replace(/\s+/g, ''); // Remove whitespace and newlines

  // If provider is specified via CLI flag, use the default model for that provider
  // unless a model is also explicitly specified via CLI flag
  const model = cliFlags.model
    ?? (cliFlags.provider ? DEFAULT_MODELS[provider] : (fileConfig['model'] as string | undefined))
    ?? DEFAULT_MODELS[provider]
    ?? DEFAULT_CONFIG.model;

  const config: Config = {
    provider,
    apiKey: rawApiKey,
    model,
    diagramFormat:
      (cliFlags.format as Config['diagramFormat']) ??
      (fileConfig['diagramFormat'] as Config['diagramFormat']) ??
      DEFAULT_CONFIG.diagramFormat,
    language: (fileConfig['language'] as string) ?? DEFAULT_CONFIG.language,
    outputDir: cliFlags.outputDir ?? (fileConfig['outputDir'] as string) ?? DEFAULT_CONFIG.outputDir,
    maxTokens: (fileConfig['maxTokens'] as number) ?? DEFAULT_CONFIG.maxTokens,
    timeout: (fileConfig['timeout'] as number) ?? DEFAULT_CONFIG.timeout,
    retries: (fileConfig['retries'] as number) ?? DEFAULT_CONFIG.retries,
    maxFileSize: parseFileSize((fileConfig['maxFileSize'] as string | number) ?? DEFAULT_CONFIG.maxFileSize),
    ignore: (fileConfig['ignore'] as string[]) ?? DEFAULT_CONFIG.ignore,
  };

  // Validate diagram format
  const validFormats: Config['diagramFormat'][] = ['mermaid', 'plantuml', 'drawio'];
  if (!validFormats.includes(config.diagramFormat)) {
    throw new Error(
      `Invalid diagram format: ${config.diagramFormat}. Use mermaid, plantuml, or drawio.`,
    );
  }

  return config;
}

export function getConfigPath(projectRoot: string): string {
  return join(projectRoot, '.codearchdoc.yml');
}
