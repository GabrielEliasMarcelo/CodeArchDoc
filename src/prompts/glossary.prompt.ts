export function glossaryPrompt(codeContext: string, projectTree: string, language: string): string {
  const codeSection = codeContext ? `\n## Source Code:\n${codeContext}\n` : '';
  return `You are a technical writer. Analyze this project and generate a technical glossary.
Write all content in ${language}.

## Project Structure:
${projectTree}
${codeSection}
## Instructions:
1. Identify all domain-specific terms, acronyms, and technical concepts used in the project
2. Define each term clearly and concisely
3. Include references to where in the codebase each term is used
4. Sort alphabetically
5. Group by category if applicable

## Output format:
### Technical Glossary

| Term | Definition | Used In |
|------|-----------|---------|
| Term | Clear definition | module/file |

### Categories

#### Domain Terms
- **Term**: Definition

#### Technical Concepts
- **Term**: Definition

#### Acronyms
- **ACRONYM**: Full form — definition`;
}
