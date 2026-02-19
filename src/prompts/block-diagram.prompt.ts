import type { DiagramGenerator } from '../diagrams/diagram.interface.js';

export function blockDiagramPrompt(
  projectTree: string,
  codeContext: string,
  language: string,
  diagramGenerator: DiagramGenerator,
): string {
  const blockSyntax = diagramGenerator.getSyntaxInstructions('block');
  const blockExample = diagramGenerator.getExampleTemplate('block');

  return `You are a software architect. Analyze this project and generate a high-level Block Diagram showing the major subsystems and their interactions.
Write all descriptions in ${language}.

## Project Structure:
${projectTree}

## Source Code Context:
${codeContext}

## Instructions:
1. Identify 3-10 major subsystems/modules (e.g., API layer, business logic, data layer)
2. Identify external dependencies (databases, caches, third-party services, APIs)
3. Show data flow and communication patterns between blocks
4. Label technologies and protocols used (e.g., "Express API", "PostgreSQL", "Redis", "HTTPS")

## Diagram Guidelines:
- Keep it high-level (3-10 major blocks maximum)
- Focus on architectural boundaries, not implementation details
- Show both internal subsystems and external dependencies
- Include technology stack labels for each block
- Use clear directional arrows to show data flow

${blockSyntax}

## Output format:

### Block Diagram
${blockExample}

### System Components
[Detailed description of each block, its responsibilities, and technology choices]

### Data Flows
[Description of key data flows and integration patterns between components]`;
}
