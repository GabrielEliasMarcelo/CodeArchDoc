import type { DiagramGenerator, DiagramType } from './diagram.interface.js';
import {
  DRAWIO_C4_CONTEXT_SYNTAX,
  DRAWIO_C4_CONTEXT_EXAMPLE,
  DRAWIO_C4_CONTAINER_SYNTAX,
  DRAWIO_C4_CONTAINER_EXAMPLE,
  DRAWIO_C4_COMPONENT_SYNTAX,
  DRAWIO_C4_COMPONENT_EXAMPLE,
  DRAWIO_C4_CODE_SYNTAX,
  DRAWIO_C4_CODE_EXAMPLE,
  DRAWIO_CLASS_SYNTAX,
  DRAWIO_CLASS_EXAMPLE,
  DRAWIO_BLOCK_SYNTAX,
  DRAWIO_BLOCK_EXAMPLE,
} from './syntax/drawio-syntax.js';

export class DrawioDiagramGenerator implements DiagramGenerator {
  readonly format = 'drawio' as const;
  readonly fileExtension = '.drawio';

  getSyntaxInstructions(diagramType: DiagramType): string {
    switch (diagramType) {
      case 'c4-context':
        return DRAWIO_C4_CONTEXT_SYNTAX;
      case 'c4-container':
        return DRAWIO_C4_CONTAINER_SYNTAX;
      case 'c4-component':
        return DRAWIO_C4_COMPONENT_SYNTAX;
      case 'c4-code':
        return DRAWIO_C4_CODE_SYNTAX;
      case 'class':
        return DRAWIO_CLASS_SYNTAX;
      case 'block':
        return DRAWIO_BLOCK_SYNTAX;
      default:
        return '';
    }
  }

  getExampleTemplate(diagramType: DiagramType): string {
    switch (diagramType) {
      case 'c4-context':
        return DRAWIO_C4_CONTEXT_EXAMPLE;
      case 'c4-container':
        return DRAWIO_C4_CONTAINER_EXAMPLE;
      case 'c4-component':
        return DRAWIO_C4_COMPONENT_EXAMPLE;
      case 'c4-code':
        return DRAWIO_C4_CODE_EXAMPLE;
      case 'class':
        return DRAWIO_CLASS_EXAMPLE;
      case 'block':
        return DRAWIO_BLOCK_EXAMPLE;
      default:
        return '';
    }
  }

  validateSyntax(diagramCode: string): boolean {
    // Basic validation - check for draw.io XML structure
    return diagramCode.includes('<mxfile') && diagramCode.includes('</mxfile>');
  }

  wrapDiagram(diagramCode: string): string {
    // Draw.io diagrams should already be complete XML
    // If missing wrapper, add basic structure
    if (diagramCode.includes('<mxfile')) {
      return diagramCode;
    }
    return `<mxfile host="app.diagrams.net">
  <diagram name="Diagram">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
${diagramCode}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;
  }
}
