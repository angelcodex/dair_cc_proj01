# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev      # Start development server at http://localhost:3000
npm run build    # Production build
npm run lint     # Run ESLint
npm start        # Start production server
```

## Architecture Overview

This is a **Deep Research Agent** - a multi-agent AI research system that performs parallel web research on any topic, synthesizes findings, and generates publication-ready reports.

### Agent Pipeline (4 Phases)

1. **Orchestrator Agent** (`decomposeResearchTopic`) - Analyzes topic and decomposes into 3-5 distinct sub-topics
2. **Parallel Sub-Agents** (`runParallelResearch`) - Multiple agents research sub-topics simultaneously using Exa search tools via `Promise.allSettled()`
3. **Synthesis** (`synthesizeReport`) - Combines all findings into unified report structure
4. **Beautifier Agent** (`beautifyReport`) - Transforms report into publication-ready markdown with YAML frontmatter

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/agent/orchestrator.ts` | Core agent orchestration and parallel execution logic |
| `src/lib/agent/tools.ts` | Exa search MCP tools (search, get_contents, find_similar) |
| `src/lib/agent/prompts.ts` | System prompts for all agents |
| `src/lib/agent/types.ts` | TypeScript interfaces for research data structures |
| `src/app/api/research/route.ts` | SSE streaming API endpoint |
| `src/lib/hooks/useResearchSession.ts` | React hook for frontend state management |

### API Streaming Pattern

The `/api/research` endpoint uses Server-Sent Events (SSE) to stream progress:
- Events: `decomposing` → `subtopics` → `researching` → `progress` (per sub-topic) → `synthesizing` → `beautifying` → `complete`
- Frontend parses stream in `useResearchSession` hook with buffered chunk handling

### Agent SDK Usage

All agents use `@anthropic-ai/claude-agent-sdk` with:
- `query()` function for agent execution
- `createSdkMcpServer()` for Exa search tools
- `permissionMode: "bypassPermissions"` for automated execution
- Model: `claude-sonnet-4-5`

### Environment Variables

Required in `.env.local`:
- `ANTHROPIC_API_KEY` - Claude API key
- `EXA_API_KEY` - Exa search API key

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** Shadcn/ui + Tailwind CSS v4
- **Agents:** Claude Agent SDK with Exa MCP tools
- **Streaming:** Server-Sent Events for real-time progress
