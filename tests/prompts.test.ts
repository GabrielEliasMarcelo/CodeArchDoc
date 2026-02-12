import { describe, it, expect } from 'vitest';
import { c4ContextPrompt } from '../src/prompts/c4-context.prompt.js';
import { c4ContainerPrompt } from '../src/prompts/c4-container.prompt.js';
import { c4ComponentPrompt } from '../src/prompts/c4-component.prompt.js';
import { c4CodePrompt } from '../src/prompts/c4-code.prompt.js';
import { classDiagramPrompt } from '../src/prompts/class-diagram.prompt.js';
import { modulePrompt } from '../src/prompts/module.prompt.js';
import { glossaryPrompt } from '../src/prompts/glossary.prompt.js';

describe('prompt templates', () => {
  const tree = 'src/\n  app.ts\n  util.ts';
  const code = 'const x = 1;\nfunction hello() {}';
  const lang = 'en-US';

  it('c4ContextPrompt returns valid string with context', () => {
    const result = c4ContextPrompt(tree, code, lang);
    expect(result).toContain('C4 Context');
    expect(result).toContain(tree);
    expect(result).toContain('mermaid');
    expect(result).toContain(lang);
  });

  it('c4ContainerPrompt returns valid string', () => {
    const result = c4ContainerPrompt(tree, code, lang);
    expect(result).toContain('C4 Container');
    expect(result).toContain('mermaid');
  });

  it('c4ComponentPrompt returns valid string', () => {
    const result = c4ComponentPrompt(code, lang);
    expect(result).toContain('C4 Component');
    expect(result).toContain('mermaid');
  });

  it('c4CodePrompt returns valid string', () => {
    const result = c4CodePrompt(code, lang);
    expect(result).toContain('C4 Code');
    expect(result).toContain('classDiagram');
  });

  it('classDiagramPrompt returns valid string', () => {
    const result = classDiagramPrompt(code, lang);
    expect(result).toContain('Class Diagram');
    expect(result).toContain('classDiagram');
  });

  it('modulePrompt includes module name', () => {
    const result = modulePrompt('auth', code, lang);
    expect(result).toContain('auth');
    expect(result).toContain('Public API');
  });

  it('glossaryPrompt returns valid string', () => {
    const result = glossaryPrompt(code, tree, lang);
    expect(result).toContain('Glossary');
    expect(result).toContain(tree);
  });
});
