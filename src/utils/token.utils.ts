const CHARS_PER_TOKEN = 4;

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function truncateToTokenLimit(text: string, maxTokens: number): string {
  const maxChars = maxTokens * CHARS_PER_TOKEN;
  if (text.length <= maxChars) {
    return text;
  }

  return text.slice(0, maxChars) + '\n\n[... context truncated due to size limits ...]';
}

/**
 * Extracts ONLY top-level declarations from source code.
 * Ultra-compact: only class/interface/enum names and exported function signatures.
 * Skips imports, consts, private members, etc. to minimize tokens.
 */
export function extractStructuralSummary(fileContent: string): string {
  const lines = fileContent.split('\n');
  const significant: string[] = [];

  for (const line of lines) {
    const trimmed = line.trimStart();
    // Only keep top-level declarations that define the architecture
    if (
      /^(export\s+)?(abstract\s+)?class\s+/.test(trimmed)
      || /^(export\s+)?interface\s+/.test(trimmed)
      || /^(export\s+)?type\s+\w+/.test(trimmed)
      || /^(export\s+)?enum\s+/.test(trimmed)
      || /^(export\s+)?(async\s+)?function\s+/.test(trimmed)
      || /^(export\s+default\s+)/.test(trimmed)
      // C#/Java style
      || /^(public|internal|private)\s+(class|interface|enum|abstract|static)\s+/.test(trimmed)
      || /^\[.*\]$/.test(trimmed) // Decorators/attributes
    ) {
      significant.push(trimmed);
    }
  }

  return significant.join('\n');
}

/**
 * Builds a compact context from chunks by extracting only top-level declarations.
 * Groups by directory and only includes files that have meaningful declarations.
 */
export function buildCompactContext(
  chunks: Array<{ files: Array<{ relativePath: string }>; content: string }>,
  maxTokens?: number,
): string {
  const parts: string[] = [];

  for (const chunk of chunks) {
    for (const file of chunk.files) {
      const fileSection = extractFileFromChunkContent(chunk.content, file.relativePath);
      if (fileSection) {
        const summary = extractStructuralSummary(fileSection);
        if (summary) {
          parts.push(`// ${file.relativePath}\n${summary}`);
        }
      }
    }
  }

  const result = parts.join('\n');
  if (maxTokens && estimateTokens(result) > maxTokens) {
    return truncateToTokenLimit(result, maxTokens);
  }
  return result;
}

/**
 * Builds the most compact context possible: just file paths grouped by directory.
 * Useful when even structural summaries are too large.
 */
export function buildFileListContext(
  chunks: Array<{ files: Array<{ relativePath: string }> }>,
): string {
  const files = chunks.flatMap((c) => c.files.map((f) => f.relativePath));
  return files.join('\n');
}

function extractFileFromChunkContent(chunkContent: string, relativePath: string): string | null {
  const marker = `--- File: ${relativePath} ---`;
  const startIdx = chunkContent.indexOf(marker);
  if (startIdx === -1) return null;

  const contentStart = startIdx + marker.length + 1;
  const nextMarker = chunkContent.indexOf('\n--- File: ', contentStart);
  if (nextMarker === -1) {
    return chunkContent.slice(contentStart);
  }
  return chunkContent.slice(contentStart, nextMarker);
}

export function estimateCost(
  tokens: number,
  provider: string,
): { inputCost: number; outputCost: number; totalEstimate: number } {
  const rates: Record<string, { input: number; output: number }> = {
    claude: { input: 3.0 / 1_000_000, output: 15.0 / 1_000_000 },
    openai: { input: 2.5 / 1_000_000, output: 10.0 / 1_000_000 },
    deepseek: { input: 0.14 / 1_000_000, output: 0.28 / 1_000_000 },
    gemini: { input: 1.25 / 1_000_000, output: 5.0 / 1_000_000 }, // Gemini 1.5 Pro pricing
  };

  const rate = rates[provider] ?? rates['openai']!;
  const estimatedOutputTokens = Math.ceil(tokens * 0.5);

  return {
    inputCost: tokens * rate.input,
    outputCost: estimatedOutputTokens * rate.output,
    totalEstimate: tokens * rate.input + estimatedOutputTokens * rate.output,
  };
}
