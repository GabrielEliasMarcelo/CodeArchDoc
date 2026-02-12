export function c4ContextPrompt(projectTree: string, configFiles: string, language: string): string {
  return `You are a software architect. Analyze this project and generate a C4 Context Diagram.
Write all descriptions in ${language}.

## Project Structure:
${projectTree}

## Config Files:
${configFiles}

## Instructions:
1. Identify the main system and its name
2. Identify all external actors (users, external systems, APIs)
3. Identify all relationships between actors and the system
4. Generate a Mermaid C4Context diagram
5. Below the diagram, write a detailed description of each element

## Output format:
### C4 Context Diagram
\`\`\`mermaid
C4Context
  title System Context Diagram - [System Name]
  Person(user, "User", "Description")
  System(system, "System Name", "Description")
  System_Ext(ext, "External System", "Description")
  Rel(user, system, "Uses")
\`\`\`

### Description
[Detailed description of each element and relationship]`;
}
