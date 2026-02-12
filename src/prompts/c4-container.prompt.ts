export function c4ContainerPrompt(projectTree: string, codeContext: string, language: string): string {
  return `You are a software architect. Analyze this project and generate a C4 Container Diagram.
Write all descriptions in ${language}.

## Project Structure:
${projectTree}

## Source Code Context:
${codeContext}

## Instructions:
1. Identify the main system boundary
2. Identify all containers (applications, databases, file systems, etc.)
3. Identify the technology stack of each container
4. Map the relationships and data flows between containers
5. Generate a Mermaid C4Container diagram
6. Below the diagram, describe each container in detail

## Output format:
### C4 Container Diagram
\`\`\`mermaid
C4Container
  title Container Diagram - [System Name]
  Person(user, "User", "Description")
  System_Boundary(boundary, "System Name") {
    Container(app, "Application", "Technology", "Description")
    ContainerDb(db, "Database", "Technology", "Description")
  }
  Rel(user, app, "Uses", "HTTPS")
  Rel(app, db, "Reads/Writes", "SQL")
\`\`\`

### Description
[Detailed description of each container, its purpose, and technology choices]`;
}
