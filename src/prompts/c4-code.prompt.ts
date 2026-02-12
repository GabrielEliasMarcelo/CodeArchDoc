export function c4CodePrompt(codeContext: string, language: string): string {
  return `You are a software architect. Analyze this source code and generate a C4 Code-level diagram.
Write all descriptions in ${language}.

## Source Code:
${codeContext}

## Instructions:
1. Identify the most important classes, interfaces, and their relationships
2. Show inheritance, composition, and dependency relationships
3. Include key methods and properties
4. Generate a Mermaid class diagram representing the code-level view
5. Below the diagram, describe the design patterns and architectural decisions

## Output format:
### C4 Code Diagram
\`\`\`mermaid
classDiagram
  class ClassName {
    +property: type
    +method(): returnType
  }
  ClassName1 --|> ClassName2 : inherits
  ClassName1 --> ClassName3 : uses
\`\`\`

### Design Decisions
[Detailed description of patterns, design decisions, and code-level architecture]`;
}
