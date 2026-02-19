import type { DiagramGenerator, DiagramType } from './diagram.interface.js';
import {
  MERMAID_C4_CONTEXT_SYNTAX,
  MERMAID_C4_CONTEXT_EXAMPLE,
  MERMAID_C4_CONTAINER_SYNTAX,
  MERMAID_C4_CONTAINER_EXAMPLE,
  MERMAID_C4_COMPONENT_SYNTAX,
  MERMAID_C4_COMPONENT_EXAMPLE,
  MERMAID_C4_CODE_SYNTAX,
  MERMAID_C4_CODE_EXAMPLE,
  MERMAID_CLASS_SYNTAX,
  MERMAID_CLASS_EXAMPLE,
  MERMAID_BLOCK_SYNTAX,
  MERMAID_BLOCK_EXAMPLE,
} from './syntax/mermaid-syntax.js';

export class MermaidDiagramGenerator implements DiagramGenerator {
  readonly format = 'mermaid' as const;
  readonly fileExtension = '.md';

  getSyntaxInstructions(diagramType: DiagramType): string {
    switch (diagramType) {
      case 'c4-context':
        return MERMAID_C4_CONTEXT_SYNTAX;
      case 'c4-container':
        return MERMAID_C4_CONTAINER_SYNTAX;
      case 'c4-component':
        return MERMAID_C4_COMPONENT_SYNTAX;
      case 'c4-code':
        return MERMAID_C4_CODE_SYNTAX;
      case 'class':
        return MERMAID_CLASS_SYNTAX;
      case 'block':
        return MERMAID_BLOCK_SYNTAX;
      default:
        return '';
    }
  }

  getExampleTemplate(diagramType: DiagramType): string {
    switch (diagramType) {
      case 'c4-context':
        return MERMAID_C4_CONTEXT_EXAMPLE;
      case 'c4-container':
        return MERMAID_C4_CONTAINER_EXAMPLE;
      case 'c4-component':
        return MERMAID_C4_COMPONENT_EXAMPLE;
      case 'c4-code':
        return MERMAID_C4_CODE_EXAMPLE;
      case 'class':
        return MERMAID_CLASS_EXAMPLE;
      case 'block':
        return MERMAID_BLOCK_EXAMPLE;
      default:
        return '';
    }
  }

  validateSyntax(diagramCode: string): boolean {
    // Basic validation - check for mermaid keywords
    const mermaidKeywords = [
      'C4Context',
      'C4Container',
      'C4Component',
      'classDiagram',
      'graph',
      'flowchart',
    ];
    return mermaidKeywords.some((keyword) => diagramCode.includes(keyword));
  }

  wrapDiagram(diagramCode: string): string {
    // If already wrapped in code fence, return as-is
    if (diagramCode.includes('```mermaid')) {
      return diagramCode;
    }
    // Wrap in mermaid code fence
    return `\`\`\`mermaid\n${diagramCode}\n\`\`\``;
  }
}
