export function c4ContextContainerPrompt(projectTree: string, codeContext: string, language: string): string {
  return `You are a software architect. Analyze this project and generate BOTH a C4 Context Diagram AND a C4 Container Diagram.
Write all descriptions in ${language}.

## Project Structure:
${projectTree}

## Source Code Context:
${codeContext}

## Instructions:
Generate TWO diagrams in a single response:

### PART 1 — C4 Context Diagram
1. Identify the main system and its name
2. Identify all external actors (users, external systems, APIs)
3. Identify all relationships between actors and the system

### PART 2 — C4 Container Diagram
1. Identify the main system boundary
2. Identify all containers (applications, databases, file systems, etc.)
3. Identify the technology stack of each container
4. Map the relationships and data flows between containers

## Output format (follow this structure exactly):

---BEGIN_C4_CONTEXT---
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
[Detailed description of each element and relationship]
---END_C4_CONTEXT---

---BEGIN_C4_CONTAINER---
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
[Detailed description of each container, its purpose, and technology choices]
---END_C4_CONTAINER---`;
}

export function c4ComponentCodePrompt(codeContext: string, language: string): string {
  return `You are a software architect. Analyze this source code and generate BOTH a C4 Component Diagram AND a C4 Code-level Diagram.
Write all descriptions in ${language}.

## Source Code:
${codeContext}

## Instructions:
Generate TWO diagrams in a single response:

### PART 1 — C4 Component Diagram
1. Identify the main container this code belongs to
2. Identify all major components (classes, modules, services)
3. Map dependencies and relationships between components

### PART 2 — C4 Code Diagram
1. Identify the most important classes, interfaces, and their relationships
2. Show inheritance, composition, and dependency relationships
3. Include key methods and properties

## Output format (follow this structure exactly):

---BEGIN_C4_COMPONENT---
### C4 Component Diagram
\`\`\`mermaid
C4Component
  title Component Diagram - [Container Name]
  Container_Boundary(boundary, "Container Name") {
    Component(comp1, "Component Name", "Technology", "Description")
    Component(comp2, "Component Name", "Technology", "Description")
  }
  Rel(comp1, comp2, "Uses")
\`\`\`

### Components
[Detailed description of each component and its responsibilities]
---END_C4_COMPONENT---

---BEGIN_C4_CODE---
### C4 Code Diagram
\`\`\`mermaid
classDiagram
  class ClassName {
    +property: type
    +method(): returnType
  }
  ClassName1 --|> ClassName2 : inherits
  ClassName1 --> ClassName3 : uses
\`\`\`

### Design Decisions
[Detailed description of patterns, design decisions, and code-level architecture]
---END_C4_CODE---`;
}
