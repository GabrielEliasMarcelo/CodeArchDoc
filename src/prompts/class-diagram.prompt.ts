export function classDiagramInstructions(language: string): string {
  return `You are a software architect. Analyze the source code provided and generate a comprehensive class diagram.
Write all descriptions in ${language}.

## Instructions:
1. Identify all classes, interfaces, types, and enums
2. Map inheritance (extends), implementation (implements), and composition relationships
3. Include key properties and methods with visibility modifiers
4. Group related classes together
5. Generate a Mermaid class diagram
6. Below the diagram, describe key relationships and patterns

## Output format:
### Class Diagram
\`\`\`mermaid
classDiagram
  class ClassName {
    -privateField: type
    +publicField: type
    #protectedMethod(): returnType
    +publicMethod(): returnType
  }
  class InterfaceName {
    <<interface>>
    +method(): returnType
  }
  ClassName ..|> InterfaceName : implements
  ClassName1 --|> ClassName2 : extends
  ClassName1 *-- ClassName3 : composition
  ClassName1 o-- ClassName4 : aggregation
\`\`\`

### Relationships
[Detailed description of class relationships, design patterns, and entity roles]`;
}

export function classDiagramMergePrompt(partialDiagrams: string[], language: string): string {
  return `You are a software architect. You have partial class diagram analyses from different parts of a codebase.
Merge them into a single comprehensive class diagram in Mermaid format.
Write all descriptions in ${language}.

## Partial Analyses:
${partialDiagrams.map((d, i) => `### Part ${i + 1}\n${d}`).join('\n\n')}

## Instructions:
1. Merge all classes, interfaces, types, and enums into one unified diagram
2. Deduplicate any repeated entities
3. Preserve all relationships (inheritance, composition, aggregation)
4. Generate one cohesive Mermaid class diagram

## Output format:
### Class Diagram
\`\`\`mermaid
classDiagram
  [merged diagram here]
\`\`\`

### Relationships
[Unified description of class relationships, design patterns, and entity roles]`;
}

/** @deprecated Use classDiagramInstructions + context separation instead */
export function classDiagramPrompt(codeContext: string, language: string): string {
  return `${classDiagramInstructions(language)}\n\n## Source Code:\n${codeContext}`;
}
