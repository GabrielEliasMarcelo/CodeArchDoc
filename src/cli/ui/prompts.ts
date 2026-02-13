import inquirer from 'inquirer';

export interface InitAnswers {
  provider: 'claude' | 'openai' | 'deepseek' | 'gemini';
  apiKey: string;
  diagramFormat: 'mermaid';
  language: string;
}

export async function runInitWizard(): Promise<InitAnswers> {
  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'provider',
      message: 'Which AI provider do you want to use?',
      choices: [
        { name: 'Claude (Anthropic) - Best quality', value: 'claude' },
        { name: 'Gemini (Google) - Great quality, large context', value: 'gemini' },
        { name: 'OpenAI (GPT-4) - Good quality', value: 'openai' },
        { name: 'DeepSeek - Cheapest option', value: 'deepseek' },
      ],
    },
    {
      type: 'password',
      name: 'apiKey',
      message: 'Enter your API key (stored in CODEARCHDOC_API_KEY env var):',
      mask: '*',
      validate: (input: string) => input.length > 0 || 'API key is required',
    },
    {
      type: 'list',
      name: 'diagramFormat',
      message: 'Diagram format:',
      choices: [{ name: 'Mermaid', value: 'mermaid' }],
    },
    {
      type: 'list',
      name: 'language',
      message: 'Documentation language:',
      choices: [
        { name: 'English (en-US)', value: 'en-US' },
        { name: 'Português (pt-BR)', value: 'pt-BR' },
      ],
    },
  ]);

  return answers as InitAnswers;
}
