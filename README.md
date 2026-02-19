# CodeArchDoc

> AI-powered automatic code documentation generator with C4 architecture model, class diagrams, block diagrams, and EventCatalog integration.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-green.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org)

[Leia em Portugues](README.pt-BR.md)

---

## What is CodeArchDoc?

CodeArchDoc is an open-source CLI tool that analyzes any codebase and automatically generates comprehensive architectural documentation using AI. It supports multiple AI providers (Claude, OpenAI, DeepSeek, Gemini) and produces detailed documentation in multiple diagram formats (Mermaid, PlantUML, Draw.io).

### What it generates

- **C4 Model** (all 4 levels) — Context, Container, Component, and Code diagrams
- **Class Diagrams** — entity relationships, inheritance, composition
- **Block Diagrams** — high-level system architecture overview (NEW!)
- **Module Overview** — purpose, responsibilities, and dependencies for all modules
- **Technical Glossary** — key terms and concepts of the project
- **EventCatalog** — automatic detection and documentation of event-driven architectures (NEW!)

### Performance

CodeArchDoc is optimized for speed and cost. It uses only **5 API requests** regardless of project size — even for projects with 800+ files. Structural code analysis extracts only class/interface/function declarations, keeping token usage minimal.

## Quick Start

### Installation

```bash
npm install -g codearchdoc
```

### Setup

```bash
codearchdoc init
```

The interactive wizard will ask you to:
1. Select your AI provider (Claude, OpenAI, DeepSeek, or Gemini)
2. Enter your API key
3. Choose diagram format (Mermaid)
4. Choose documentation language (en-US, pt-BR, or both)

### Generate Documentation

```bash
# Generate/update only what changed
codearchdoc generate

# Force full regeneration
codearchdoc generate --full

# Generate only specific documentation
codearchdoc generate --only c4
codearchdoc generate --only classes
codearchdoc generate --only blocks
codearchdoc generate --only modules

# Generate with different diagram formats
codearchdoc generate --format=plantuml
codearchdoc generate --format=drawio
codearchdoc generate --format=mermaid  # default
```

### Generate EventCatalog (NEW!)

For event-driven architectures, automatically detect and document events, publishers, and subscribers:

```bash
# Generate EventCatalog documentation
codearchdoc eventcatalog

# Filter by domain
codearchdoc eventcatalog --domain authentication

# Skip schema generation
codearchdoc eventcatalog --no-schemas

# Custom version
codearchdoc eventcatalog --version 2.0.0

# Scan every subdirectory as a separate project and merge into one catalog
codearchdoc eventcatalog --allprojects

# Control how many AI calls run in parallel (default: 3)
codearchdoc eventcatalog --allprojects --concurrency 5
```

## Commands

| Command | Description |
|---|---|
| `codearchdoc init` | Interactive setup wizard |
| `codearchdoc generate` | Generate/update documentation (smart diff) |
| `codearchdoc generate --full` | Force full regeneration |
| `codearchdoc generate --only <type>` | Generate specific doc type (c4, classes, blocks, modules) |
| `codearchdoc generate --format <format>` | Choose diagram format (mermaid, plantuml, drawio) |
| `codearchdoc eventcatalog` | Generate EventCatalog for event-driven architectures |
| `codearchdoc eventcatalog --allprojects` | Scan every subdirectory as a project and merge into one catalog |
| `codearchdoc eventcatalog --allprojects --concurrency <n>` | Same, with N parallel AI calls (default: 3) |
| `codearchdoc status` | Show what changed since last generation |
| `codearchdoc cost-estimate` | Estimate token usage and cost before running |
| `codearchdoc config set <key> <value>` | Update configuration |
| `codearchdoc hook install` | Install optional pre-commit git hook |
| `codearchdoc hook uninstall` | Remove pre-commit git hook |

## Configuration

CodeArchDoc uses a `.codearchdoc.yml` file in your project root:

```yaml
provider: claude                    # claude | openai | deepseek | gemini
apiKey: ${CODEARCHDOC_API_KEY}      # reads from environment variable
model: claude-sonnet-4-5-20250929   # model to use
diagramFormat: mermaid              # mermaid | plantuml | drawio
language: en-US                     # en-US | pt-BR
outputDir: docs                     # output directory
maxTokens: 100000                   # max tokens per execution
timeout: 60000                      # API timeout in ms
retries: 3                          # retry attempts on failure
maxFileSize: 500KB                  # skip files larger than this
ignore:                             # paths to ignore
  - node_modules
  - dist
  - .git
```

### API Key Security

Your API key is **never** stored in plain text in the config file. It references an environment variable:

```bash
# .env (add to .gitignore)
CODEARCHDOC_API_KEY=sk-your-key-here
```

Or pass it directly:

```bash
codearchdoc generate --api-key=sk-your-key-here
```

## AI Providers

| Provider | Models | Setup |
|---|---|---|
| **Claude** | claude-sonnet-4-5, claude-haiku-4-5 | [Get API key](https://console.anthropic.com/) |
| **OpenAI** | gpt-4o, gpt-4o-mini | [Get API key](https://platform.openai.com/) |
| **DeepSeek** | deepseek-chat, deepseek-reasoner | [Get API key](https://platform.deepseek.com/) |
| **Gemini** | gemini-2.5-flash, gemini-2.5-pro, gemini-flash-latest | [Get API key](https://aistudio.google.com/app/apikey) |

### Provider-Specific Notes

**Gemini Models**: Available models include:
- `gemini-2.5-flash` (default, fastest and latest)
- `gemini-2.5-pro` (more capable)
- `gemini-flash-latest` (auto-updated to latest flash model)
- `gemini-pro-latest` (auto-updated to latest pro model)
- See [all available models](https://ai.google.dev/gemini-api/docs/models)

## Output Structure

```
docs/
├── architecture/
│   ├── c4-context.md          # C4 Level 1 - Context Diagram
│   ├── c4-container.md        # C4 Level 2 - Container Diagram
│   ├── c4-component.md        # C4 Level 3 - Component Diagram
│   └── c4-code.md             # C4 Level 4 - Code Diagram
├── diagrams/
│   └── class-diagram.md       # Class diagram
├── modules/
│   └── overview.md            # Module overview (all modules in one file)
├── glossary.md                # Technical glossary
└── .codearchdoc-cache.json    # Internal cache (do not edit)
```

## Smart Diff

CodeArchDoc is smart about regeneration. It caches SHA hashes of every analyzed file. On subsequent runs, it only sends changed files to the AI, saving time and API costs.

Use `codearchdoc status` to see what's outdated without making any API calls.

## Error Handling & Fallback

CodeArchDoc implements robust error handling with automatic fallback:

### Automatic Retry
- Each step retries up to 3 times with exponential backoff
- Smart categorization of errors (auth, rate limit, network, timeout)
- Specific diagnostic messages for each error type

### Graceful Degradation
- **If a step fails**: Continues with the next step
- **If some steps succeed**: Generates partial documentation
- **If all steps fail**: Provides detailed error report

### Error Report
When errors occur, CodeArchDoc generates a detailed `error-report.md` with:
- Summary of completed vs. failed steps
- Categorized errors with specific solutions
- Stack traces for debugging
- Recovery commands to retry only failed steps

Example output after partial failure:
```
⚠️  Generation completed with errors:
   ✅ Completed: 3/4 (75%)
   ❌ Failed: 1

📄  Detailed error report saved to: docs/error-report.md
```

The error report includes actionable solutions like:
```bash
# Retry only failed steps
npx codearchdoc generate --only c4
npx codearchdoc generate --only classes
```

## New Features

### Multi-Format Diagram Support

Generate diagrams in your preferred format:

- **Mermaid** (`.md`) - Default, works great in GitHub/GitLab
- **PlantUML** (`.puml`) - Open in IDEs with PlantUML plugins
- **Draw.io** (`.drawio`) - Open in draw.io desktop or web app

```bash
# Generate with PlantUML
codearchdoc generate --format=plantuml

# Generate with Draw.io
codearchdoc generate --format=drawio

# Override config file format
codearchdoc generate --format=mermaid
```

### Block Diagrams

High-level system architecture diagrams showing:
- 3-10 major subsystems
- External dependencies (databases, APIs, services)
- Data flow directions
- Technology stack labels

```bash
# Generate only block diagram
codearchdoc generate --only blocks

# Generate all docs including block diagram
codearchdoc generate
```

### EventCatalog Integration

For event-driven architectures, automatically detect and document:

- **Events**: UserCreated, OrderPlaced, PaymentProcessed, etc.
- **Publishers/Producers**: Services that emit events
- **Subscribers/Consumers**: Services that handle events
- **Schemas**: JSON Schema for event payloads
- **Domains**: Logical groupings of services and events

```bash
# Detect and document all events
codearchdoc eventcatalog

# Filter by domain
codearchdoc eventcatalog --domain authentication

# View in EventCatalog UI
cd docs/eventcatalog
npx @eventcatalog/eventcatalog dev
# Open http://localhost:3000
```

**What it detects:**
- Class names with: Event, Message, Command, Query, Notification
- Methods: emit(), publish(), send(), subscribe(), on()
- Decorators: @Event, @EventHandler, @Subscribe
- Framework patterns: EventEmitter, Kafka, RabbitMQ, etc.

### Multi-Project EventCatalog (`--allprojects`)

When run from a monorepo or workspace root, `--allprojects` scans every immediate subdirectory as a separate project and merges all results into a single unified EventCatalog:

```bash
# From the monorepo root
codearchdoc eventcatalog --allprojects

# With 5 parallel AI calls for faster processing
codearchdoc eventcatalog --allprojects --concurrency 5
```

**How it works:**

```
monorepo-root/
├── service-orders/     ← scanned as "service-orders"
├── service-payments/   ← scanned as "service-payments"
├── service-auth/       ← scanned as "service-auth"
└── docs/
    └── eventcatalog/   ← single merged catalog
        ├── events/
        │   ├── service-orders_OrderCreated/
        │   ├── service-payments_PaymentProcessed/
        │   └── service-auth_UserLoggedIn/
        ├── services/
        └── domains/
```

Each project is analyzed independently so its code context stays within the AI token limit. Event/service/domain IDs are automatically prefixed with the project folder name (e.g., `service-orders_OrderCreated`) to prevent collisions in the merged catalog.

The pipeline runs in two phases for maximum performance:

1. **Phase 1 — Scan (fully parallel):** All projects are scanned and chunked simultaneously. Pure disk I/O, no API rate limits involved.
2. **Phase 2 — AI analysis (concurrency-controlled):** AI calls run `--concurrency` at a time (default 3), balancing speed against provider rate limits.

Projects with no scannable files or failed AI calls are skipped with a warning — they never abort the entire run.

## Git Hooks (Optional)

```bash
# Install pre-commit hook
codearchdoc hook install

# Remove it
codearchdoc hook uninstall
```

The hook runs `codearchdoc generate --silent` before each commit. If the AI is unavailable, the hook **warns but does not block** the commit.

## CI/CD Integration

### GitHub Actions

```yaml
name: Update Docs
on:
  push:
    branches: [main]

jobs:
  docs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm i -g codearchdoc
      - run: codearchdoc generate --silent
        env:
          CODEARCHDOC_API_KEY: ${{ secrets.CODEARCHDOC_API_KEY }}
      - uses: stefanzweifel/git-auto-commit-action@v5
        with:
          commit_message: "docs: auto-update documentation [skip ci]"
```

## How It Works

```
codearchdoc generate
        │
        ▼
  1. Scan Codebase       → Reads file tree, applies ignores
        ▼
  2. Diff Analysis       → Compares cache hashes with current state
        ▼
  3. Structural Extract  → Extracts class/interface/function declarations (ultra-compact)
        ▼
  4. AI Analysis         → Sends 5 optimized requests to selected provider
        │                    ├─ C4 Context + Container  (1 request)
        │                    ├─ C4 Component + Code     (1 request)
        │                    ├─ Class Diagram            (1 request)
        │                    ├─ Module Overview           (1 request)
        │                    └─ Glossary                  (1 request)
        ▼
  5. Assembly            → Builds final .md files from AI responses
        ▼
  6. Cache Update        → Updates .codearchdoc-cache.json
```

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting a PR.

## License

MIT
