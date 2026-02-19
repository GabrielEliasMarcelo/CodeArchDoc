export const MERMAID_C4_CONTEXT_SYNTAX = `Use Mermaid C4Context syntax:
\`\`\`mermaid
C4Context
  title System Context Diagram - [System Name]
  Person(user, "User", "Description")
  System(system, "System Name", "Description")
  System_Ext(ext, "External System", "Description")
  Rel(user, system, "Uses")
\`\`\``;

export const MERMAID_C4_CONTEXT_EXAMPLE = `\`\`\`mermaid
C4Context
  title System Context Diagram - [System Name]
  Person(user, "User", "Description")
  System(system, "System Name", "Description")
  System_Ext(ext, "External System", "Description")
  Rel(user, system, "Uses")
\`\`\``;

export const MERMAID_C4_CONTAINER_SYNTAX = `Use Mermaid C4Container syntax:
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
\`\`\``;

export const MERMAID_C4_CONTAINER_EXAMPLE = `\`\`\`mermaid
C4Container
  title Container Diagram - [System Name]
  Person(user, "User", "Description")
  System_Boundary(boundary, "System Name") {
    Container(app, "Application", "Technology", "Description")
    ContainerDb(db, "Database", "Technology", "Description")
  }
  Rel(user, app, "Uses", "HTTPS")
  Rel(app, db, "Reads/Writes", "SQL")
\`\`\``;

export const MERMAID_C4_COMPONENT_SYNTAX = `Use Mermaid C4Component syntax:
\`\`\`mermaid
C4Component
  title Component Diagram - [Container Name]
  Container_Boundary(boundary, "Container Name") {
    Component(comp1, "Component Name", "Technology", "Description")
    Component(comp2, "Component Name", "Technology", "Description")
  }
  Rel(comp1, comp2, "Uses")
\`\`\``;

export const MERMAID_C4_COMPONENT_EXAMPLE = `\`\`\`mermaid
C4Component
  title Component Diagram - [Container Name]
  Container_Boundary(boundary, "Container Name") {
    Component(comp1, "Component Name", "Technology", "Description")
    Component(comp2, "Component Name", "Technology", "Description")
  }
  Rel(comp1, comp2, "Uses")
\`\`\``;

export const MERMAID_C4_CODE_SYNTAX = `Use Mermaid classDiagram syntax:
\`\`\`mermaid
classDiagram
  class ClassName {
    +property: type
    +method(): returnType
  }
  ClassName1 --|> ClassName2 : inherits
  ClassName1 --> ClassName3 : uses
\`\`\``;

export const MERMAID_C4_CODE_EXAMPLE = `\`\`\`mermaid
classDiagram
  class ClassName {
    +property: type
    +method(): returnType
  }
  ClassName1 --|> ClassName2 : inherits
  ClassName1 --> ClassName3 : uses
\`\`\``;

export const MERMAID_CLASS_SYNTAX = `Use Mermaid classDiagram syntax:
\`\`\`mermaid
classDiagram
  class ClassName {
    -privateField: type
    +publicField: type
    #protectedMethod(): returnType
    +publicMethod(): returnType
  }
  class InterfaceName {
    <<interface>>
    +method(): returnType
  }
  ClassName ..|> InterfaceName : implements
  ClassName1 --|> ClassName2 : extends
  ClassName1 *-- ClassName3 : composition
  ClassName1 o-- ClassName4 : aggregation
\`\`\``;

export const MERMAID_CLASS_EXAMPLE = `\`\`\`mermaid
classDiagram
  class ClassName {
    -privateField: type
    +publicField: type
    #protectedMethod(): returnType
    +publicMethod(): returnType
  }
  class InterfaceName {
    <<interface>>
    +method(): returnType
  }
  ClassName ..|> InterfaceName : implements
  ClassName1 --|> ClassName2 : extends
  ClassName1 *-- ClassName3 : composition
  ClassName1 o-- ClassName4 : aggregation
\`\`\``;

export const MERMAID_BLOCK_SYNTAX = `Use Mermaid graph syntax for block diagrams:
\`\`\`mermaid
graph TB
  subgraph "Application Layer"
    API[API Gateway<br/>Express.js]
    Auth[Authentication<br/>JWT]
  end
  subgraph "Data Layer"
    DB[(Database<br/>PostgreSQL)]
    Cache[(Cache<br/>Redis)]
  end
  User((User)) --> API
  API --> Auth
  Auth --> DB
  API --> Cache
\`\`\``;

export const MERMAID_BLOCK_EXAMPLE = `\`\`\`mermaid
graph TB
  subgraph "Application Layer"
    API[API Gateway<br/>Express.js]
    Auth[Authentication<br/>JWT]
  end
  subgraph "Data Layer"
    DB[(Database<br/>PostgreSQL)]
    Cache[(Cache<br/>Redis)]
  end
  User((User)) --> API
  API --> Auth
  Auth --> DB
  API --> Cache
\`\`\``;
