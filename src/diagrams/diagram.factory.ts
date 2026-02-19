import type { DiagramFormat, DiagramGenerator } from './diagram.interface.js';
import { MermaidDiagramGenerator } from './mermaid.diagram.js';
import { PlantUMLDiagramGenerator } from './plantuml.diagram.js';
import { DrawioDiagramGenerator } from './drawio.diagram.js';

export function createDiagramGenerator(format: DiagramFormat): DiagramGenerator {
  switch (format) {
    case 'mermaid':
      return new MermaidDiagramGenerator();
    case 'plantuml':
      return new PlantUMLDiagramGenerator();
    case 'drawio':
      return new DrawioDiagramGenerator();
    default:
      throw new Error(`Unknown diagram format: ${format}. Use mermaid, plantuml, or drawio.`);
  }
}
