export function modulePrompt(moduleName: string, codeContext: string, language: string): string {
  return `You are a software documentation specialist. Analyze this module and generate detailed documentation.
Write all content in ${language}.

## Module: ${moduleName}

## Source Code:
${codeContext}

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
