export function classDiagramPrompt(codeContext: string, language: string): string {
  return `You are a software architect. Analyze this source code and generate a comprehensive class diagram.
Write all descriptions in ${language}.

## Source Code:
${codeContext}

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
