export function c4ComponentPrompt(codeContext: string, language: string): string {
  return `You are a software architect. Analyze this source code and generate a C4 Component Diagram.
Write all descriptions in ${language}.

## Source Code:
${codeContext}

## Instructions:
1. Identify the main container this code belongs to
2. Identify all major components (classes, modules, services)
3. Map dependencies and relationships between components
4. Generate a Mermaid C4Component diagram
5. Below the diagram, describe each component's responsibilities

## Output format:
### C4 Component Diagram
\`\`\`mermaid
C4Component
  title Component Diagram - [Container Name]
  Container_Boundary(boundary, "Container Name") {
    Component(comp1, "Component Name", "Technology", "Description")
    Component(comp2, "Component Name", "Technology", "Description")
  }
  Rel(comp1, comp2, "Uses")
\`\`\`

### Components
[Detailed description of each component and its responsibilities]`;
}
