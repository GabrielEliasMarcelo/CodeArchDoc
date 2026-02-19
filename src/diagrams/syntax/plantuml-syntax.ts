export const PLANTUML_C4_CONTEXT_SYNTAX = `Use PlantUML C4 Context syntax:
@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Context.puml

title System Context Diagram - [System Name]

Person(user, "User", "Description")
System(system, "System Name", "Description")
System_Ext(ext, "External System", "Description")
Rel(user, system, "Uses")
@enduml`;

export const PLANTUML_C4_CONTEXT_EXAMPLE = `@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Context.puml

title System Context Diagram - [System Name]

Person(user, "User", "Description")
System(system, "System Name", "Description")
System_Ext(ext, "External System", "Description")
Rel(user, system, "Uses")
@enduml`;

export const PLANTUML_C4_CONTAINER_SYNTAX = `Use PlantUML C4 Container syntax:
@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Container.puml

title Container Diagram - [System Name]

Person(user, "User", "Description")
System_Boundary(boundary, "System Name") {
  Container(app, "Application", "Technology", "Description")
  ContainerDb(db, "Database", "Technology", "Description")
}
Rel(user, app, "Uses", "HTTPS")
Rel(app, db, "Reads/Writes", "SQL")
@enduml`;

export const PLANTUML_C4_CONTAINER_EXAMPLE = `@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Container.puml

title Container Diagram - [System Name]

Person(user, "User", "Description")
System_Boundary(boundary, "System Name") {
  Container(app, "Application", "Technology", "Description")
  ContainerDb(db, "Database", "Technology", "Description")
}
Rel(user, app, "Uses", "HTTPS")
Rel(app, db, "Reads/Writes", "SQL")
@enduml`;

export const PLANTUML_C4_COMPONENT_SYNTAX = `Use PlantUML C4 Component syntax:
@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Component.puml

title Component Diagram - [Container Name]

Container_Boundary(boundary, "Container Name") {
  Component(comp1, "Component Name", "Technology", "Description")
  Component(comp2, "Component Name", "Technology", "Description")
}
Rel(comp1, comp2, "Uses")
@enduml`;

export const PLANTUML_C4_COMPONENT_EXAMPLE = `@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Component.puml

title Component Diagram - [Container Name]

Container_Boundary(boundary, "Container Name") {
  Component(comp1, "Component Name", "Technology", "Description")
  Component(comp2, "Component Name", "Technology", "Description")
}
Rel(comp1, comp2, "Uses")
@enduml`;

export const PLANTUML_C4_CODE_SYNTAX = `Use PlantUML class diagram syntax:
@startuml
class ClassName {
  +property: type
  +method(): returnType
}
ClassName1 --|> ClassName2 : inherits
ClassName1 --> ClassName3 : uses
@enduml`;

export const PLANTUML_C4_CODE_EXAMPLE = `@startuml
class ClassName {
  +property: type
  +method(): returnType
}
ClassName1 --|> ClassName2 : inherits
ClassName1 --> ClassName3 : uses
@enduml`;

export const PLANTUML_CLASS_SYNTAX = `Use PlantUML class diagram syntax:
@startuml
class ClassName {
  -privateField: type
  +publicField: type
  #protectedMethod(): returnType
  +publicMethod(): returnType
}
interface InterfaceName {
  +method(): returnType
}
ClassName ..|> InterfaceName : implements
ClassName1 --|> ClassName2 : extends
ClassName1 *-- ClassName3 : composition
ClassName1 o-- ClassName4 : aggregation
@enduml`;

export const PLANTUML_CLASS_EXAMPLE = `@startuml
class ClassName {
  -privateField: type
  +publicField: type
  #protectedMethod(): returnType
  +publicMethod(): returnType
}
interface InterfaceName {
  +method(): returnType
}
ClassName ..|> InterfaceName : implements
ClassName1 --|> ClassName2 : extends
ClassName1 *-- ClassName3 : composition
ClassName1 o-- ClassName4 : aggregation
@enduml`;

export const PLANTUML_BLOCK_SYNTAX = `Use PlantUML component/package syntax for block diagrams:
@startuml
package "Application Layer" {
  [API Gateway\\nExpress.js] as API
  [Authentication\\nJWT] as Auth
}
package "Data Layer" {
  database "PostgreSQL" as DB
  database "Redis" as Cache
}
actor User
User --> API
API --> Auth
Auth --> DB
API --> Cache
@enduml`;

export const PLANTUML_BLOCK_EXAMPLE = `@startuml
package "Application Layer" {
  [API Gateway\\nExpress.js] as API
  [Authentication\\nJWT] as Auth
}
package "Data Layer" {
  database "PostgreSQL" as DB
  database "Redis" as Cache
}
actor User
User --> API
API --> Auth
Auth --> DB
API --> Cache
@enduml`;
