export type DiagramFormat = 'mermaid' | 'plantuml' | 'drawio';
export type DiagramType = 'c4-context' | 'c4-container' | 'c4-component' | 'c4-code' | 'class' | 'block';

export interface DiagramGenerator {
  readonly format: DiagramFormat;
  readonly fileExtension: string;

  getSyntaxInstructions(diagramType: DiagramType): string;
  getExampleTemplate(diagramType: DiagramType): string;
  validateSyntax(diagramCode: string): boolean;
  wrapDiagram(diagramCode: string): string;
}
