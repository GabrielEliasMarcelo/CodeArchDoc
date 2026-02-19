export function eventCatalogPrompt(
  projectTree: string,
  codeContext: string,
  language: string,
): string {
  return `You are an event-driven architecture analyst. Analyze this codebase and extract a complete event catalog.

CRITICAL OUTPUT REQUIREMENT:
Your response MUST be a single JSON object with EXACTLY these three top-level keys: "events", "services", "domains".
Do NOT use any other key name (not "event_catalog", not "catalog", not "data" — only "events", "services", "domains").
Do NOT wrap the result. Do NOT add any text before or after the JSON.

## Project Structure:
${projectTree}

## Source Code:
${codeContext}

## What to Detect:

### Events / Messages
Look for:
- Class or interface names containing: Event, Message, Command, Query, Notification, DomainEvent
- Decorators: @Event, @Message, @IntegrationEvent, @DomainEvent
- Schema or DTO files used as event payloads
- Type definitions that represent event payloads

### Services (Publishers and Consumers)
For each service/module/class, determine:
- Which events it SENDS (publishes, emits, produces, dispatches)
- Which events it RECEIVES (subscribes, consumes, handles, listens to)

Look for patterns like:
- emit(), publish(), send(), dispatch(), produce() → the class SENDS those events
- on(), subscribe(), consume(), handle(), listen() → the class RECEIVES those events
- Decorators: @EventPublisher, @Produces → SENDS
- Decorators: @EventHandler, @Subscribe, @OnEvent, @KafkaListener → RECEIVES
- Framework patterns: EventEmitter, Kafka, RabbitMQ, Azure Service Bus, AWS EventBridge

### Domains
Group related services into logical bounded contexts or domains.

## REQUIRED OUTPUT STRUCTURE:

The relationship between events and services is declared on the SERVICE, not on the event.
Services have "sends" (events they publish) and "receives" (events they consume).
Events do NOT have producers or consumers fields.

Your JSON response MUST start with { "events": and have exactly this shape:

{
  "events": [
    {
      "id": "UserCreated",
      "name": "User Created",
      "version": "1.0.0",
      "summary": "Fired when a new user account is created successfully",
      "description": "Detailed markdown description of when and why this event is fired, its business significance, and any important notes about its payload.",
      "schema": {
        "type": "object",
        "properties": {
          "userId": { "type": "string", "format": "uuid", "description": "Unique user identifier" },
          "email": { "type": "string", "format": "email" },
          "createdAt": { "type": "string", "format": "date-time" }
        },
        "required": ["userId", "email", "createdAt"]
      },
      "sourceFiles": ["src/events/user-created.ts"]
    }
  ],
  "services": [
    {
      "id": "UserService",
      "name": "User Service",
      "version": "1.0.0",
      "summary": "Manages user registration, authentication, and profile management",
      "description": "Detailed markdown description of the service responsibilities, technology stack, and architectural role.",
      "sends": ["UserCreated", "UserUpdated", "UserDeleted"],
      "receives": ["EmailVerified", "PasswordResetRequested"],
      "sourceFiles": ["src/services/user.service.ts"]
    }
  ],
  "domains": [
    {
      "id": "Identity",
      "name": "Identity Domain",
      "version": "1.0.0",
      "summary": "Handles user identity, authentication, and authorization",
      "services": ["UserService", "AuthService"],
      "sends": ["UserCreated", "UserLoggedIn"],
      "receives": ["EmailVerified"]
    }
  ]
}

## Rules:
1. Write all summaries and descriptions in ${language}
2. **NEVER translate identifiers.** The "id", "name", "sends", "receives", and "services" fields MUST preserve the EXACT original names found in the source code. Do NOT translate, rename, or reformat them. If the code has "PedidoCriado", the id must be "PedidoCriado" — not "OrderCreated". If the code has "OrderCreated", keep "OrderCreated" — not "PedidoCriado".
3. The top-level keys MUST be "events", "services", "domains" — no other names are acceptable
4. "sends" on a service = events the service publishes/emits
5. "receives" on a service = events the service consumes/handles
6. Events do NOT have "producers" or "consumers" fields
7. **CRITICAL for cross-domain visibility:** "sends" and "receives" on domains MUST be filled. They are the aggregated events for that bounded context. Collect all "sends" from every service in the domain into the domain's "sends", and all "receives" from every service in the domain into the domain's "receives". This is required for the global architecture graph to show connections between domains.
8. "services" on a domain must be an array of service IDs that belong to that domain
9. For schemas, use JSON Schema draft-07 format
10. If no event-driven patterns are found, return: {"events": [], "services": [], "domains": []}`;
}
