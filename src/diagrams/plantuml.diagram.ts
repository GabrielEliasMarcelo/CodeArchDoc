import type { DiagramGenerator, DiagramType } from './diagram.interface.js';
import {
  PLANTUML_C4_CONTEXT_SYNTAX,
  PLANTUML_C4_CONTEXT_EXAMPLE,
  PLANTUML_C4_CONTAINER_SYNTAX,
  PLANTUML_C4_CONTAINER_EXAMPLE,
  PLANTUML_C4_COMPONENT_SYNTAX,
  PLANTUML_C4_COMPONENT_EXAMPLE,
  PLANTUML_C4_CODE_SYNTAX,
  PLANTUML_C4_CODE_EXAMPLE,
  PLANTUML_CLASS_SYNTAX,
  PLANTUML_CLASS_EXAMPLE,
  PLANTUML_BLOCK_SYNTAX,
  PLANTUML_BLOCK_EXAMPLE,
} from './syntax/plantuml-syntax.js';

export class PlantUMLDiagramGenerator implements DiagramGenerator {
  readonly format = 'plantuml' as const;
  readonly fileExtension = '.puml';

  getSyntaxInstructions(diagramType: DiagramType): string {
    switch (diagramType) {
      case 'c4-context':
        return PLANTUML_C4_CONTEXT_SYNTAX;
      case 'c4-container':
        return PLANTUML_C4_CONTAINER_SYNTAX;
      case 'c4-component':
        return PLANTUML_C4_COMPONENT_SYNTAX;
      case 'c4-code':
        return PLANTUML_C4_CODE_SYNTAX;
      case 'class':
        return PLANTUML_CLASS_SYNTAX;
      case 'block':
        return PLANTUML_BLOCK_SYNTAX;
      default:
        return '';
    }
  }

  getExampleTemplate(diagramType: DiagramType): string {
    switch (diagramType) {
      case 'c4-context':
        return PLANTUML_C4_CONTEXT_EXAMPLE;
      case 'c4-container':
        return PLANTUML_C4_CONTAINER_EXAMPLE;
      case 'c4-component':
        return PLANTUML_C4_COMPONENT_EXAMPLE;
      case 'c4-code':
        return PLANTUML_C4_CODE_EXAMPLE;
      case 'class':
        return PLANTUML_CLASS_EXAMPLE;
      case 'block':
        return PLANTUML_BLOCK_EXAMPLE;
      default:
        return '';
    }
  }

  validateSyntax(diagramCode: string): boolean {
    // Basic validation - check for PlantUML markers
    return diagramCode.includes('@startuml') && diagramCode.includes('@enduml');
  }

  wrapDiagram(diagramCode: string): string {
    // If already wrapped, return as-is
    if (diagramCode.includes('@startuml')) {
      return diagramCode;
    }
    // Wrap in PlantUML markers
    return `@startuml\n${diagramCode}\n@enduml`;
  }
}
