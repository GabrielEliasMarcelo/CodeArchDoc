import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type {
  EventCatalogData,
  EventDefinition,
  ServiceDefinition,
  DomainDefinition,
} from '../types/eventcatalog.types.js';

export async function generateEventCatalogFiles(
  data: EventCatalogData,
  outputDir: string,
  options: { includeSchemas: boolean; defaultVersion: string },
): Promise<void> {
  const eventcatalogDir = join(outputDir, 'eventcatalog');

  // Build a lookup map: event id → resolved version, so services and domains
  // can reference the exact version that was written for each event.
  const eventVersionMap = new Map<string, string>(
    data.events.map((e) => [e.id, e.version || options.defaultVersion]),
  );
  // Same for services (domains reference service IDs)
  const serviceVersionMap = new Map<string, string>(
    data.services.map((s) => [s.id, s.version || options.defaultVersion]),
  );

  for (const event of data.events) {
    await writeEventFile(event, eventcatalogDir, options);
    if (options.includeSchemas && event.schema) {
      await writeEventSchema(event, eventcatalogDir);
    }
  }

  for (const service of data.services) {
    await writeServiceFile(service, eventcatalogDir, options, eventVersionMap);
  }

  for (const domain of data.domains) {
    await writeDomainFile(domain, eventcatalogDir, options, serviceVersionMap, eventVersionMap);
  }

  await writeArchitectureOverview(data, eventcatalogDir, options);
  await writeArchitectureFlow(data, eventcatalogDir, options);
  await writeEventCatalogConfig(data, eventcatalogDir, options);
}

/**
 * Events do NOT have producers/consumers in their frontmatter.
 * EventCatalog infers those relationships from the service sends/receives fields.
 * Ref: https://www.eventcatalog.dev/docs/development/guides/messages/events/adding-events
 */
async function writeEventFile(
  event: EventDefinition,
  baseDir: string,
  options: { defaultVersion: string },
): Promise<void> {
  const eventDir = join(baseDir, 'events', event.id);
  await mkdir(eventDir, { recursive: true });

  const version = event.version || options.defaultVersion;
  const hasSchema = Boolean(event.schema);
  const hasSources = event.sourceFiles && event.sourceFiles.length > 0;

  // Escape summary for YAML (wrap in quotes if it contains special chars)
  const summary = event.summary ? `"${event.summary.replace(/"/g, '\\"')}"` : '""';

  const content = `---
id: ${event.id}
name: ${event.name}
version: ${version}
summary: ${summary}${hasSchema ? '\nschemaPath: schema.json' : ''}
---

${event.description || ''}

${hasSources ? `## Source Files\n\n${event.sourceFiles.map((f) => `- \`${f}\``).join('\n')}\n` : ''}
<NodeGraph />
`;

  await writeFile(join(eventDir, 'index.mdx'), content, 'utf-8');
}

async function writeEventSchema(event: EventDefinition, baseDir: string): Promise<void> {
  const eventDir = join(baseDir, 'events', event.id);
  const schema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: event.name,
    ...event.schema,
  };
  await writeFile(join(eventDir, 'schema.json'), JSON.stringify(schema, null, 2), 'utf-8');
}

/**
 * Services declare sends/receives in frontmatter — this is how EventCatalog
 * builds the producer/consumer graph for events.
 * Ref: https://www.eventcatalog.dev/docs/development/guides/services/adding-services
 */
async function writeServiceFile(
  service: ServiceDefinition,
  baseDir: string,
  options: { defaultVersion: string },
  eventVersionMap: Map<string, string>,
): Promise<void> {
  const serviceDir = join(baseDir, 'services', service.id);
  await mkdir(serviceDir, { recursive: true });

  const version = service.version || options.defaultVersion;
  const hasSends = service.sends && service.sends.length > 0;
  const hasReceives = service.receives && service.receives.length > 0;
  const hasSources = service.sourceFiles && service.sourceFiles.length > 0;

  const summary = service.summary ? `"${service.summary.replace(/"/g, '\\"')}"` : '""';

  // Use the exact version each event was written with so EventCatalog can
  // resolve the reference. Falls back to the default version when the event
  // was not found in the catalog (e.g. external event referenced by name).
  const resolveEventVersion = (id: string) => eventVersionMap.get(id) ?? options.defaultVersion;

  const sendsFrontmatter = hasSends
    ? `\nsends:\n${service.sends.map((e) => `  - id: ${e}\n    version: ${resolveEventVersion(e)}`).join('\n')}`
    : '';
  const receivesFrontmatter = hasReceives
    ? `\nreceives:\n${service.receives.map((e) => `  - id: ${e}\n    version: ${resolveEventVersion(e)}`).join('\n')}`
    : '';

  const content = `---
id: ${service.id}
name: ${service.name}
version: ${version}
summary: ${summary}${sendsFrontmatter}${receivesFrontmatter}
---

${service.description || ''}

${hasSources ? `## Source Files\n\n${service.sourceFiles.map((f) => `- \`${f}\``).join('\n')}\n` : ''}
<NodeGraph />
`;

  await writeFile(join(serviceDir, 'index.mdx'), content, 'utf-8');
}

/**
 * Domains declare services in frontmatter and optionally sends/receives
 * to aggregate domain-level event flows.
 * Ref: https://www.eventcatalog.dev/docs/development/guides/domains/adding-domains
 */
async function writeDomainFile(
  domain: DomainDefinition,
  baseDir: string,
  options: { defaultVersion: string },
  serviceVersionMap: Map<string, string>,
  eventVersionMap: Map<string, string>,
): Promise<void> {
  const domainDir = join(baseDir, 'domains', domain.id);
  await mkdir(domainDir, { recursive: true });

  const version = domain.version || options.defaultVersion;
  const hasServices = domain.services && domain.services.length > 0;
  const hasSends = domain.sends && domain.sends.length > 0;
  const hasReceives = domain.receives && domain.receives.length > 0;

  const summary = domain.summary ? `"${domain.summary.replace(/"/g, '\\"')}"` : '""';

  const resolveServiceVersion = (id: string) => serviceVersionMap.get(id) ?? options.defaultVersion;
  const resolveEventVersion = (id: string) => eventVersionMap.get(id) ?? options.defaultVersion;

  const servicesFrontmatter = hasServices
    ? `\nservices:\n${domain.services.map((s) => `  - id: ${s}\n    version: ${resolveServiceVersion(s)}`).join('\n')}`
    : '';
  const sendsFrontmatter = hasSends
    ? `\nsends:\n${domain.sends.map((e) => `  - id: ${e}\n    version: ${resolveEventVersion(e)}`).join('\n')}`
    : '';
  const receivesFrontmatter = hasReceives
    ? `\nreceives:\n${domain.receives.map((e) => `  - id: ${e}\n    version: ${resolveEventVersion(e)}`).join('\n')}`
    : '';

  const content = `---
id: ${domain.id}
name: ${domain.name}
version: ${version}
summary: ${summary}${servicesFrontmatter}${sendsFrontmatter}${receivesFrontmatter}
---

${domain.summary || ''}

<NodeGraph />
`;

  await writeFile(join(domainDir, 'index.mdx'), content, 'utf-8');
}

/**
 * Generates a custom documentation page (docs/architecture-overview.mdx) that
 * renders one <NodeGraph /> per domain so the user can see every domain's
 * internal graph on a single scrollable page.
 *
 * When there are no domains, it falls back to rendering one graph per service.
 * This page becomes the EventCatalog landing page so it opens immediately on
 * `npx eventcatalog dev`.
 */
async function writeArchitectureOverview(
  data: EventCatalogData,
  baseDir: string,
  options: { defaultVersion: string },
): Promise<void> {
  const docsDir = join(baseDir, 'docs');
  await mkdir(docsDir, { recursive: true });

  const totalNodes =
    data.events.length + data.services.length + data.domains.length;

  let graphsSection: string;

  if (data.domains.length > 0) {
    graphsSection = data.domains
      .map((d) => {
        const version = d.version || options.defaultVersion;
        return `### ${d.name}\n\n${d.summary ? `${d.summary}\n\n` : ''}<NodeGraph id="${d.id}" version="${version}" type="domain" />`;
      })
      .join('\n\n---\n\n');
  } else if (data.services.length > 0) {
    // No domains — render per service instead
    graphsSection = data.services
      .map((s) => {
        const version = s.version || options.defaultVersion;
        return `### ${s.name}\n\n${s.summary ? `${s.summary}\n\n` : ''}<NodeGraph id="${s.id}" version="${version}" type="service" />`;
      })
      .join('\n\n---\n\n');
  } else {
    graphsSection = '_No domains or services were detected in this catalog._';
  }

  const content = `---
title: Architecture Overview
summary: "Full architecture overview — ${data.domains.length} domains, ${data.services.length} services, ${data.events.length} events"
---

# Architecture Overview

| | Count |
|---|---|
| Domains | ${data.domains.length} |
| Services | ${data.services.length} |
| Events | ${data.events.length} |

## Global View

> Open the **[Architecture Flow](/docs/flows/ArchitectureFlow/${options.defaultVersion})** to see the complete event-driven topology — all services connected through the events they produce and consume.
>
> You can also explore individual domains and services via the **[Visualizer](/visualiser)**.

---

## Domains

${graphsSection}
`;

  await writeFile(join(docsDir, 'architecture-overview.mdx'), content, 'utf-8');
}

/**
 * Generates a Flow resource that chains every service→event→service connection
 * so the EventCatalog visualizer can render the full event-driven graph.
 *
 * The algorithm builds steps from the perspective of each producer service:
 *   producer service  →  event  →  consumer service(s)
 *
 * This gives users a single scrollable flow that shows the complete message
 * topology across all domains.
 */
async function writeArchitectureFlow(
  data: EventCatalogData,
  baseDir: string,
  options: { defaultVersion: string },
): Promise<void> {
  if (data.services.length === 0) return;

  const flowDir = join(baseDir, 'flows', 'ArchitectureFlow');
  await mkdir(flowDir, { recursive: true });

  const resolveVersion = (id: string, map: Map<string, string>) =>
    map.get(id) ?? options.defaultVersion;

  const eventVersionMap = new Map<string, string>(
    data.events.map((e) => [e.id, e.version || options.defaultVersion]),
  );
  const serviceVersionMap = new Map<string, string>(
    data.services.map((s) => [s.id, s.version || options.defaultVersion]),
  );

  // Build a lookup: eventId → list of consumer service IDs
  const consumersOf = new Map<string, string[]>();
  for (const svc of data.services) {
    for (const eventId of svc.receives ?? []) {
      const list = consumersOf.get(eventId) ?? [];
      list.push(svc.id);
      consumersOf.set(eventId, list);
    }
  }

  // Build steps: for each service that sends events, chain
  //   service(producer) → event → service(consumer)
  interface FlowStep {
    id: string;
    title: string;
    service?: { id: string; version: string };
    message?: { id: string; version: string };
    next_step?: { id: string; label: string };
    next_steps?: { id: string; label: string }[];
  }

  const steps: FlowStep[] = [];
  const usedIds = new Set<string>();

  const uniqueId = (base: string): string => {
    let id = base;
    let n = 2;
    while (usedIds.has(id)) {
      id = `${base}_${n++}`;
    }
    usedIds.add(id);
    return id;
  };

  for (const svc of data.services) {
    if (!svc.sends || svc.sends.length === 0) continue;

    const svcStepId = uniqueId(`svc_${svc.id}`);

    const eventNextSteps: { id: string; label: string }[] = [];

    for (const eventId of svc.sends) {
      const evtStepId = uniqueId(`evt_${eventId}`);
      eventNextSteps.push({ id: evtStepId, label: eventId });

      const consumers = consumersOf.get(eventId) ?? [];
      const consumerNextSteps: { id: string; label: string }[] = [];

      for (const consumerId of consumers) {
        // Point to existing service step if it will be created as a producer,
        // otherwise create a leaf consumer step.
        const consStepId = uniqueId(`svc_${consumerId}`);
        consumerNextSteps.push({ id: consStepId, label: consumerId });
        steps.push({
          id: consStepId,
          title: consumerId,
          service: { id: consumerId, version: resolveVersion(consumerId, serviceVersionMap) },
        });
      }

      const evtStep: FlowStep = {
        id: evtStepId,
        title: eventId,
        message: { id: eventId, version: resolveVersion(eventId, eventVersionMap) },
      };
      if (consumerNextSteps.length === 1) {
        evtStep.next_step = consumerNextSteps[0];
      } else if (consumerNextSteps.length > 1) {
        evtStep.next_steps = consumerNextSteps;
      }
      steps.push(evtStep);
    }

    const svcStep: FlowStep = {
      id: svcStepId,
      title: svc.name,
      service: { id: svc.id, version: resolveVersion(svc.id, serviceVersionMap) },
    };
    if (eventNextSteps.length === 1) {
      svcStep.next_step = eventNextSteps[0];
    } else if (eventNextSteps.length > 1) {
      svcStep.next_steps = eventNextSteps;
    }
    steps.push(svcStep);
  }

  if (steps.length === 0) return;

  // Serialize steps as YAML
  const yamlSteps = steps
    .map((s) => {
      let yaml = `  - id: "${s.id}"\n    title: "${s.title}"`;
      if (s.service) {
        yaml += `\n    service:\n      id: "${s.service.id}"\n      version: "${s.service.version}"`;
      }
      if (s.message) {
        yaml += `\n    message:\n      id: "${s.message.id}"\n      version: "${s.message.version}"`;
      }
      if (s.next_step) {
        yaml += `\n    next_step:\n      id: "${s.next_step.id}"\n      label: "${s.next_step.label}"`;
      }
      if (s.next_steps) {
        yaml += `\n    next_steps:\n${s.next_steps.map((ns) => `      - id: "${ns.id}"\n        label: "${ns.label}"`).join('\n')}`;
      }
      return yaml;
    })
    .join('\n');

  const content = `---
id: ArchitectureFlow
name: Architecture Flow
version: ${options.defaultVersion}
summary: "Complete event-driven architecture flow — shows how services communicate through events across all domains"
steps:
${yamlSteps}
---

This flow shows the complete event-driven topology of the system.
Each service is connected to the events it publishes, and each event
is connected to the services that consume it.

<NodeGraph />
`;

  await writeFile(join(flowDir, 'index.mdx'), content, 'utf-8');
}

/**
 * Generates the eventcatalog.config.js required to run EventCatalog.
 * Ref: https://www.eventcatalog.dev/docs/api/config
 */
async function writeEventCatalogConfig(
  data: EventCatalogData,
  baseDir: string,
  options: { defaultVersion: string },
): Promise<void> {
  const randomId =
    Math.random().toString(36).substring(2, 10) +
    '-' +
    Math.random().toString(36).substring(2, 6) +
    '-' +
    Math.random().toString(36).substring(2, 6);

  const config = `/** @type {import('@eventcatalog/core/bin/eventcatalog.config').Config} */
export default {
  cId: '${randomId}',
  title: 'Architecture Catalog',
  organizationName: 'My Organization',
  homepageLink: 'https://eventcatalog.dev/',
  // Open the architecture overview page on startup — shows every domain graph
  // on one page. Switch to /visualiser for the interactive global graph.
  landingPage: '/docs/flows/ArchitectureFlow/${options.defaultVersion}',
  // Register the docs/ folder so EventCatalog serves it at /docs/custom/*
  customDocs: {
    sidebar: [
      {
        label: 'Architecture',
        collapsed: false,
        items: [
          { label: 'Architecture Overview', slug: 'architecture-overview' },
        ],
      },
    ],
  },
  generators: [],
};
`;

  await mkdir(baseDir, { recursive: true });
  await writeFile(join(baseDir, 'eventcatalog.config.js'), config, 'utf-8');
  await writeEventCatalogPackageJson(baseDir);
}

async function writeEventCatalogPackageJson(baseDir: string): Promise<void> {
  const pkg = {
    name: 'eventcatalog',
    version: '1.0.0',
    private: true,
    scripts: {
      dev: 'eventcatalog dev',
      build: 'eventcatalog build',
      preview: 'eventcatalog preview',
    },
    dependencies: {
      '@eventcatalog/core': 'latest',
    },
  };

  await writeFile(join(baseDir, 'package.json'), JSON.stringify(pkg, null, 2), 'utf-8');
}
