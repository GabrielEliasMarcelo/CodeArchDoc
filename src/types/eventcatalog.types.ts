export interface EventDefinition {
  id: string;
  name: string;
  version: string;
  summary: string;
  description: string;
  // producers/consumers are NOT stored on events in EventCatalog.
  // The relationship is inferred from service sends/receives fields.
  schema?: Record<string, unknown>;
  sourceFiles: string[];
}

export interface ServiceDefinition {
  id: string;
  name: string;
  version: string;
  summary: string;
  description: string;
  sends: string[];     // event IDs this service publishes
  receives: string[];  // event IDs this service consumes
  sourceFiles: string[];
}

export interface DomainDefinition {
  id: string;
  name: string;
  version: string;
  summary: string;
  services: string[];  // service IDs in this domain
  sends: string[];     // event IDs the domain publishes (optional, derived)
  receives: string[];  // event IDs the domain receives (optional, derived)
}

export interface EventCatalogData {
  events: EventDefinition[];
  services: ServiceDefinition[];
  domains: DomainDefinition[];
}
