export interface AIProvider {
  readonly name: string;
  analyze(prompt: string, context: string): Promise<string>;
  getMaxInputTokens(): number;
}
