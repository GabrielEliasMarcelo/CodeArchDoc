import type { DiagramGenerator } from '../diagrams/diagram.interface.js';

export function classDiagramInstructions(language: string, diagramGenerator: DiagramGenerator): string {
  const classSyntax = diagramGenerator.getSyntaxInstructions('class');
  const classExample = diagramGenerator.getExampleTemplate('class');

  return `You are a software architect. Analyze the source code provided and generate a comprehensive class diagram.
Write all descriptions in ${language}.

## Instructions:
1. Identify all classes, interfaces, types, and enums
2. Map inheritance (extends), implementation (implements), and composition relationships
3. Include key properties and methods with visibility modifiers
4. Group related classes together
5. Generate a class diagram using the format specified below
6. Below the diagram, describe key relationships and patterns

${classSyntax}

## Output format:
### Class Diagram
${classExample}

### Relationships
[Detailed description of class relationships, design patterns, and entity roles]`;
}

export function classDiagramMergePrompt(
  partialDiagrams: string[],
  language: string,
  diagramGenerator: DiagramGenerator,
): string {
  const classSyntax = diagramGenerator.getSyntaxInstructions('class');

  return `You are a software architect. You have partial class diagram analyses from different parts of a codebase.
Merge them into a single comprehensive class diagram.
Write all descriptions in ${language}.

## Partial Analyses:
${partialDiagrams.map((d, i) => `### Part ${i + 1}\n${d}`).join('\n\n')}

## Instructions:
1. Merge all classes, interfaces, types, and enums into one unified diagram
2. Deduplicate any repeated entities
3. Preserve all relationships (inheritance, composition, aggregation)
4. Generate one cohesive class diagram

${classSyntax}

## Output format:
### Class Diagram
[merged diagram here]

### Relationships
[Unified description of class relationships, design patterns, and entity roles]`;
}

/** @deprecated Use classDiagramInstructions + context separation instead */
export function classDiagramPrompt(
  codeContext: string,
  language: string,
  diagramGenerator: DiagramGenerator,
): string {
  return `${classDiagramInstructions(language, diagramGenerator)}\n\n## Source Code:\n${codeContext}`;
}
