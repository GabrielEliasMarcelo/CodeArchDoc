# CodeArchDoc — Design Document

**Data:** 2026-02-12
**Autor:** Gabriel Elias Marcelo
**Status:** Aprovado

---

## 1. Visão Geral

**CodeArchDoc** é um CLI open-source em TypeScript que analisa qualquer codebase e gera documentação arquitetural completa usando IA (Claude, OpenAI ou DeepSeek, à escolha do usuário).

### O que gera

- **C4 Model completo** — Context, Container, Component e Code diagrams
- **Diagrama de classes** — relações entre entidades, herança, composição
- **Visão geral da arquitetura** — descrição textual detalhada com decisões de design
- **Documentação por módulo/arquivo** — propósito, responsabilidades, API pública
- **Glossário técnico** — termos e conceitos do projeto

### Princípios

- **Language-agnostic** — a IA analisa qualquer linguagem, sem parsers específicos
- **Sob demanda + inteligente** — o dev roda quando quer, e a ferramenta analisa o `git diff` desde a última geração para atualizar apenas o que mudou
- **CLI-first** — funciona standalone, com integrações opcionais para git hooks e CI/CD
- **Multi-provider** — Claude, OpenAI e DeepSeek, configurável pelo usuário

### Formato de saída

Markdown com diagramas em Mermaid (padrão) ou PlantUML (futuro). Tudo commitado dentro de `docs/` no repositório.

---

## 2. Sistema de Providers de IA

### Configuração interativa

```bash
codearchdoc init
```

O CLI pergunta:
1. Qual provider? → Claude | OpenAI | DeepSeek
2. API Key? → token do provider escolhido
3. Formato de diagramas? → Mermaid | PlantUML
4. Idioma da documentação? → pt-BR | en-US | ambos

### Arquivo de configuração (.codearchdoc.yml)

```yaml
provider: claude
apiKey: ${CODEARCHDOC_API_KEY}
model: claude-sonnet-4-5-20250929
diagramFormat: mermaid
language: pt-BR
outputDir: docs
ignore:
  - node_modules
  - dist
  - .git
```

### Segurança

- A API key **nunca** é salva em plain text no arquivo de config
- O `.codearchdoc.yml` referencia a env var `CODEARCHDOC_API_KEY`
- O CLI também aceita flag: `codearchdoc generate --api-key=sk-xxx`
- O `.codearchdoc.yml` é commitado (sem secrets), a key fica no `.env` que vai no `.gitignore`

### Arquitetura de Providers — Padrão Strategy

```
┌─────────────────┐
│  AIProvider     │  (interface)
│  - analyze()    │
│  - generate()   │
└────────┬────────┘
         │
    ┌────┴─────┬──────────────┐
    │          │              │
 Claude    OpenAI        DeepSeek
Provider   Provider      Provider
```

Cada provider implementa a mesma interface. Trocar de IA = mudar uma linha na config.

---

## 3. Estrutura de Saída da Documentação

```
docs/
├── architecture/
│   ├── c4-context.md          # C4 Level 1 - Diagrama de Contexto
│   ├── c4-container.md        # C4 Level 2 - Diagrama de Containers
│   ├── c4-component.md        # C4 Level 3 - Diagrama de Componentes
│   └── c4-code.md             # C4 Level 4 - Diagrama de Código
├── diagrams/
│   ├── class-diagram.md       # Diagrama de classes
│   ├── sequence-diagram.md    # Diagramas de sequência (fluxos principais)
│   └── dependency-graph.md    # Grafo de dependências entre módulos
├── modules/
│   ├── src-controllers.md     # Doc por pasta/módulo
│   ├── src-services.md
│   └── ...                    # Um arquivo por módulo detectado
├── glossary.md                # Glossário técnico do projeto
├── overview.md                # Visão geral da arquitetura (textual)
└── .codearchdoc-cache.json    # Cache interno (hash dos arquivos analisados)
```

Cada arquivo `.md` segue um template consistente:
- Título e propósito
- Diagrama (Mermaid ou PlantUML)
- Descrição detalhada gerada pela IA
- Lista de responsabilidades
- Relações com outros módulos

O `.codearchdoc-cache.json` armazena o hash SHA de cada arquivo analisado. Na próxima execução, o CLI compara os hashes com o estado atual e só reenvia para a IA os arquivos que mudaram.

---

## 4. Fluxo de Execução

```
codearchdoc generate
        │
        ▼
┌──────────────────┐
│ 1. Scan Codebase │  Lê a árvore de arquivos, aplica ignores
└────────┬─────────┘
         ▼
┌──────────────────┐
│ 2. Diff Analysis │  Compara hashes do cache com estado atual
└────────┬─────────┘  (--full pula esse passo)
         ▼
┌──────────────────┐
│ 3. Chunking      │  Agrupa arquivos em chunks para não estourar
└────────┬─────────┘  o context window da IA
         ▼
┌──────────────────┐
│ 4. AI Analysis   │  Envia cada chunk pro provider selecionado
└────────┬─────────┘  com prompts especializados por tipo de doc
         ▼
┌──────────────────┐
│ 5. Assembly      │  Monta os .md finais a partir das respostas
└────────┬─────────┘
         ▼
┌──────────────────┐
│ 6. Cache Update  │  Atualiza .codearchdoc-cache.json
└──────────────────┘
```

### Detalhes

- **Chunking inteligente:** Projetos grandes não cabem em uma única chamada de IA. O CLI divide por módulo/pasta e envia múltiplas requisições. Para a visão C4 de contexto e container, ele envia um resumo da estrutura geral (árvore de pastas + config files). Para diagramas de classe e componentes, envia o código agrupado por módulo.
- **Prompts especializados:** Cada tipo de documentação (C4, classes, sequência) tem um prompt template específico otimizado. Não é um prompt genérico — cada saída tem instruções claras do formato esperado.
- **Progress bar:** O CLI mostra progresso em tempo real com `ora` — qual etapa está rodando, quantos chunks faltam, estimativa de tokens consumidos.

---

## 5. Comandos do CLI

```bash
# Setup
codearchdoc init                    # Wizard interativo de configuração
codearchdoc init --provider claude  # Init direto com provider

# Geração
codearchdoc generate                # Gera/atualiza apenas o que mudou
codearchdoc generate --full         # Regenera tudo do zero
codearchdoc generate --only c4      # Gera apenas documentação C4
codearchdoc generate --only classes # Gera apenas diagrama de classes
codearchdoc generate --only modules # Gera apenas docs de módulos

# Git Hooks
codearchdoc hook install            # Instala pre-commit hook
codearchdoc hook uninstall          # Remove o hook

# Utilitários
codearchdoc status                  # Mostra o que mudou desde última geração
codearchdoc cost-estimate           # Estima custo de tokens antes de rodar
codearchdoc config set provider openai  # Altera config sem recriar
codearchdoc config set language en-US
```

### Destaques

- **`--only`** permite gerar parcial — útil quando o dev só quer atualizar os diagramas de classe depois de um refactor.
- **`cost-estimate`** mostra estimativa de tokens e custo antes de gastar.
- **`status`** funciona como um `git status` para documentação — mostra o que está desatualizado. Sem chamar IA.
- **`hook install`** cria um pre-commit hook opcional.

---

## 6. Estrutura do Projeto (código-fonte)

```
CodeArchDoc/
├── src/
│   ├── cli/
│   │   ├── index.ts              # Entry point, registro dos comandos
│   │   ├── commands/
│   │   │   ├── init.ts           # codearchdoc init
│   │   │   ├── generate.ts       # codearchdoc generate
│   │   │   ├── status.ts         # codearchdoc status
│   │   │   ├── cost-estimate.ts  # codearchdoc cost-estimate
│   │   │   ├── hook.ts           # codearchdoc hook install/uninstall
│   │   │   └── config.ts         # codearchdoc config set
│   │   └── ui/
│   │       ├── spinner.ts        # Progress com ora
│   │       └── prompts.ts        # Wizard interativo com inquirer
│   ├── core/
│   │   ├── scanner.ts            # Scan da codebase (árvore de arquivos)
│   │   ├── differ.ts             # Diff analysis (compara hashes)
│   │   ├── chunker.ts            # Chunking inteligente por módulo
│   │   ├── assembler.ts          # Monta os .md finais
│   │   └── cache.ts              # Leitura/escrita do cache JSON
│   ├── providers/
│   │   ├── provider.interface.ts # Interface AIProvider
│   │   ├── claude.provider.ts    # Implementação Claude
│   │   ├── openai.provider.ts    # Implementação OpenAI
│   │   ├── deepseek.provider.ts  # Implementação DeepSeek
│   │   └── provider.factory.ts   # Factory que instancia o provider certo
│   ├── prompts/
│   │   ├── c4-context.prompt.ts  # Template prompt C4 Level 1
│   │   ├── c4-container.prompt.ts
│   │   ├── c4-component.prompt.ts
│   │   ├── c4-code.prompt.ts
│   │   ├── class-diagram.prompt.ts
│   │   ├── sequence.prompt.ts
│   │   ├── dependency.prompt.ts
│   │   ├── module.prompt.ts
│   │   └── glossary.prompt.ts
│   ├── config/
│   │   └── config.loader.ts      # Lê .codearchdoc.yml + env vars
│   └── utils/
│       ├── file.utils.ts         # Helpers de filesystem
│       └── token.utils.ts        # Estimativa de tokens
├── tests/
├── package.json
├── tsconfig.json
├── .codearchdoc.yml.example
├── README.md                     # English
├── README.pt-BR.md               # Português
└── LICENSE
```

### Dependências principais

- `commander` — parsing de comandos CLI
- `inquirer` — wizard interativo
- `ora` — spinners de progresso
- `js-yaml` — parse do `.codearchdoc.yml`
- `@anthropic-ai/sdk` / `openai` — SDKs dos providers
- `glob` — scan de arquivos
- `vitest` — testes

---

## 7. Git Hooks & CI/CD

### Git Hook (opcional)

`codearchdoc hook install` cria um pre-commit hook:

```bash
#!/bin/sh
codearchdoc generate --silent
git add docs/
```

O hook é **opt-in**, nunca forçado. Se a IA estiver indisponível, o hook falha com warning mas **não bloqueia o commit**.

### CI/CD — GitHub Actions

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

---

## 8. Estratégia de Prompts

Cada tipo de documentação tem um prompt template com instruções precisas. Todos seguem o mesmo padrão:

1. **Role** — define o papel da IA (arquiteto, documentador)
2. **Context** — injeta o código/estrutura relevante
3. **Instructions** — passos claros e numerados
4. **Output format** — exemplo exato do formato esperado com Mermaid

### Exemplo — C4 Context Prompt

```typescript
export const c4ContextPrompt = (projectTree: string, configFiles: string) => `
You are a software architect. Analyze this project and generate a C4 Context Diagram.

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
[Detailed description of each element and relationship]
`;
```

---

## 9. Tratamento de Erros & Limites

| Cenário | Comportamento |
|---|---|
| API key inválida | Erro claro com instrução de como corrigir |
| Rate limit do provider | Retry com backoff exponencial (3 tentativas, 2s → 4s → 8s) |
| Context window estourado | Re-chunk automático — divide em partes menores |
| Resposta da IA mal formatada | Tenta extrair o diagrama. Se falhar, loga warning e pula |
| Sem conexão | Erro imediato |
| Projeto vazio | Warning informativo |
| Timeout da API | Timeout configurável (padrão 60s). Após 3 falhas, pula e continua |

### Limites de segurança

- **Max file size:** Arquivos acima de 500KB são ignorados
- **Max tokens por execução:** Configurável, default 100k tokens
- **Arquivos sensíveis:** Ignora `.env`, `credentials`, `secrets` automaticamente
- **`.codearchdocignore`:** Arquivo opcional no formato `.gitignore`

```yaml
# .codearchdoc.yml
maxTokens: 100000
timeout: 60000
retries: 3
maxFileSize: 500KB
```

---

## 10. MVP v1.0

- `init`, `generate`, `generate --full`, `status`, `cost-estimate`
- Providers: Claude, OpenAI e DeepSeek
- Formato: Mermaid
- Docs: C4 (4 níveis), diagrama de classes, overview, glossário, módulos
- Diff-based (cache com hashes)
- Config via `.codearchdoc.yml`
- README em PT-BR e EN

### Roadmap futuro

- **v1.1:** PlantUML, diagrama de sequência, diagrama de dependências, `--only` filter
- **v1.2:** `hook install/uninstall`, GitHub Actions template, `--silent` mode
- **v2.0:** Monorepos, comparação entre branches, Web UI local, plugin VS Code
