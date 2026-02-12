const CHARS_PER_TOKEN = 4;

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function estimateCost(
  tokens: number,
  provider: string,
): { inputCost: number; outputCost: number; totalEstimate: number } {
  const rates: Record<string, { input: number; output: number }> = {
    claude: { input: 3.0 / 1_000_000, output: 15.0 / 1_000_000 },
    openai: { input: 2.5 / 1_000_000, output: 10.0 / 1_000_000 },
    deepseek: { input: 0.14 / 1_000_000, output: 0.28 / 1_000_000 },
  };

  const rate = rates[provider] ?? rates['openai']!;
  const estimatedOutputTokens = Math.ceil(tokens * 0.5);

  return {
    inputCost: tokens * rate.input,
    outputCost: estimatedOutputTokens * rate.output,
    totalEstimate: tokens * rate.input + estimatedOutputTokens * rate.output,
  };
}
