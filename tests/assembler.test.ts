import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { assembleDocument, writeDocSection, writeDocFile } from '../src/core/assembler.js';

describe('assembleDocument', () => {
  it('should create a DocSection with correct filename', () => {
    const section = assembleDocument('C4 Context', 'Some content');
    expect(section.filename).toBe('c4-context.md');
    expect(section.title).toBe('C4 Context');
    expect(section.content).toContain('# C4 Context');
    expect(section.content).toContain('Some content');
    expect(section.content).toContain('CodeArchDoc');
  });

  it('should sanitize filename', () => {
    const section = assembleDocument('My Special! Diagram @2', 'content');
    expect(section.filename).toBe('my-special-diagram-2.md');
  });
});

describe('writeDocSection', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-asm-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should write doc section to correct subdirectory', async () => {
    const section = assembleDocument('Test', 'Test content');
    const filePath = await writeDocSection(tempDir, 'architecture', section);

    expect(existsSync(filePath)).toBe(true);
    const content = await readFile(filePath, 'utf-8');
    expect(content).toContain('Test content');
  });
});

describe('writeDocFile', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-doc-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should write doc file with correct format', async () => {
    const filePath = await writeDocFile(tempDir, 'glossary.md', 'Glossary', 'Term definitions');

    expect(existsSync(filePath)).toBe(true);
    const content = await readFile(filePath, 'utf-8');
    expect(content).toContain('# Glossary');
    expect(content).toContain('Term definitions');
  });
});
