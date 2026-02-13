export function modulePrompt(moduleName: string, codeContext: string, language: string): string {
  const codeSection = codeContext ? `\n## Source Code:\n${codeContext}\n` : '';
  return `You are a software documentation specialist. Analyze this module and generate detailed documentation.
Write all content in ${language}.

## Module: ${moduleName}
${codeSection}
## Instructions:
1. Describe the module's purpose and responsibilities
2. List the public API (exported functions, classes, types)
3. Describe how this module relates to other parts of the system
4. Document any important configuration or setup requirements
5. List key dependencies

## Output format:
### Purpose
[Brief description of what this module does]

### Responsibilities
- [Responsibility 1]
- [Responsibility 2]
- ...

### Public API
| Export | Type | Description |
|--------|------|-------------|
| name | function/class/type | description |

### Dependencies
- [Dependency and why it's used]

### Usage
\`\`\`typescript
// Example usage
\`\`\``;
}

export function moduleOverviewPrompt(language: string): string {
  return `You are a software documentation specialist. Analyze the project structure and code signatures provided and generate a complete module overview document.
Write all content in ${language}.

## Instructions:
1. Group files by their top-level directory (module/package)
2. For each module, describe its purpose, main classes/functions, and responsibilities
3. Describe how modules relate to each other
4. Keep descriptions concise — 2-3 sentences per module
5. Generate ONE comprehensive document covering ALL modules

## Output format:
## Project Modules Overview

### [Module Name]
**Path:** \`path/to/module/\`
**Purpose:** [Brief description]
**Key components:** [List main classes/functions]
**Dependencies:** [Other modules it depends on]

(repeat for each module)

## Module Dependency Map
[Describe how modules connect and depend on each other]`;
}
