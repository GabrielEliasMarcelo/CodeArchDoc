# CodeArchDoc

> AI-powered automatic code documentation generator with C4 architecture model, class diagrams, and more.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-green.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org)

[Leia em Portugues](README.pt-BR.md)

---

## What is CodeArchDoc?

CodeArchDoc is an open-source CLI tool that analyzes any codebase and automatically generates comprehensive architectural documentation using AI. It supports multiple AI providers (Claude, OpenAI, DeepSeek, Gemini) and produces detailed documentation with Mermaid diagrams.

### What it generates

- **C4 Model** (all 4 levels) — Context, Container, Component, and Code diagrams
- **Class Diagrams** — entity relationships, inheritance, composition
- **Module Overview** — purpose, responsibilities, and dependencies for all modules
- **Technical Glossary** — key terms and concepts of the project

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
codearchdoc generate --only modules
```

## Commands

| Command | Description |
|---|---|
| `codearchdoc init` | Interactive setup wizard |
| `codearchdoc generate` | Generate/update documentation (smart diff) |
| `codearchdoc generate --full` | Force full regeneration |
| `codearchdoc generate --only <type>` | Generate specific doc type (c4, classes, modules) |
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
diagramFormat: mermaid              # mermaid (plantuml coming soon)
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
