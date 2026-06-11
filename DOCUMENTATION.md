# Documentation — AI-Assisted Workflow Review PoC

## Table of Contents

1. [Approach Overview](#approach-overview)
2. [Architecture Decisions](#architecture-decisions)
3. [LLM Integration](#llm-integration)
4. [Diagram Rendering](#diagram-rendering)
5. [UI/UX Decisions](#uiux-decisions)
6. [Tradeoffs & Limitations](#tradeoffs--limitations)
7. [Future Improvements](#future-improvements)

---

## Approach Overview

### Philosophy

This PoC is designed as a **working vertical slice** rather than a production-ready application. The goal is to demonstrate a complete flow — from diagram visualization → AI analysis → actionable findings — with enough depth to show thoughtful engineering decisions at every layer.

I chose to build a single **Next.js** application that handles both frontend and backend in one project. This eliminates the complexity of managing two separate services, simplifies deployment, and lets the focus stay on the core feature rather than infrastructure wiring.

### Key Principles

- **Thoughtful over comprehensive**: Better to do a few things well than many things poorly
- **Type safety end-to-end**: TypeScript types + Zod validation from API input through LLM output
- **No magic**: All LLM behavior is controlled through explicit prompt construction and validated output
- **Read-only**: The AI reviews but never modifies the workflow diagram

---

## Architecture Decisions

### Why Next.js (Single Full-Stack App)

| Option Considered | Pros | Cons | Verdict |
|-------------------|------|------|---------|
| **Next.js App Router** ✅ | Full-stack in one project; shared TS types between FE/BE; API routes keep LLM key server-side; built-in optimization | Heavier framework than needed for a pure PoC | **Selected** — best balance of speed and safety |
| **Express + Vite** (separate FE/BE) | More realistic microservice architecture; independent scaling | Two repos or monorepo complexity; CORS config; separate deployments | Overkill for a PoC |
| **Express + plain HTML/JS** | Lightweight; zero build step | No React ecosystem; harder to build interactive diagram | Too low-level for the UI requirements |
| **Pure client-side (no backend)** | Simplest architecture | Exposes LLM API key in browser; no server-side validation | Security risk, even for PoC |

**Decision rationale**: Next.js API routes keep the LLM call server-side (API key never reaches the client), while sharing TypeScript types between frontend and backend. It's the fastest path to a working demo without sacrificing security, type safety, or developer experience.

### End-to-End Type System

All data flows through clearly defined TypeScript interfaces validated by Zod:

```
Workflow → WorkflowSchema (Zod) → Prompt Builder → LLM → LLMResponseSchema (Zod) → Finding[] → UI
```

Zod schemas serve dual duty:
1. **Input validation**: Reject malformed workflow data before it reaches the LLM (saving API cost and preventing hallucinations on garbage input)
2. **Output validation**: Ensure the LLM response matches our expected structure — critical because LLMs can drift in their JSON format, and we need guarantees before rendering

**Alternative**: Could have used raw `JSON.parse` with manual field checks, but Zod provides declarative schemas, detailed error messages, and TypeScript type inference from schemas for free.

---

## LLM Integration

### Why Google Gemini (gemini-2.5-flash)

| Model Considered | Pros | Cons | Verdict |
|-----------------|------|------|---------|
| **Gemini 2.5 Flash** ✅ | Native JSON output via `responseMimeType`; fast inference (~2-4s); generous free tier; strong structured reasoning | Newer ecosystem, fewer community examples | **Selected** — best cost/speed/quality balance for PoC |
| **GPT-4o (OpenAI)** | Most mature JSON mode; huge community; excellent at analysis | $0.005/1K input tokens; requires paid API key; adds vendor lock-in | Strong alternative, but Gemini's native JSON mode and free tier make it better for a PoC |
| **Claude 3.5 Sonnet (Anthropic)** | Excellent reasoning; strong at following complex instructions | Less mature structured output support; requires separate JSON parsing; more expensive | Good for production, but structured output support lagged at time of PoC |

**Decision rationale**: Gemini 2.5 Flash offers native `responseMimeType: 'application/json'` which guarantees valid JSON output from the model layer itself — not just a prompt instruction that the model might ignore. Combined with fast inference speed and the free tier, it's the optimal choice for a PoC that needs to be quick to set up, cost-effective to demo, and reliable in its output structure.

### Hybrid Analysis Engine (Rules + LLM)

To balance speed, cost, and reliability, the backend uses a hybrid approach:

1. **Deterministic Rules Engine (TypeScript)**: Runs instantly and catches objective, data-quality issues (e.g., missing owners, missing personnel, missing descriptions, mathematically proven cost outliers, and orphaned activities). These findings are tagged with a ⚡ Rule badge.
2. **LLM Analysis (Gemini)**: Analyzes the workflow for nuanced, subjective issues that require reasoning (e.g., sequence gaps, bottlenecks, resource overload, and duplicate activities). These findings are tagged with a ✨ AI badge.

**Why this is better than pure LLM:** It guarantees 100% reproducibility for obvious errors while saving LLM tokens and preventing hallucinated math (like miscalculating cost averages).

### Prompt Design Strategy

The prompt uses a **system/user split** architecture:

**System prompt** (constant):
- Defines the "expert process analyst" persona
- Lists the 5 nuanced finding categories assigned to the LLM (the other 6 are handled by the Rules Engine)
- Specifies the exact JSON schema for output
- Sets behavioral rules (no false positives, reference real IDs, be actionable, order by severity)

**User prompt** (dynamic per workflow):
- Presents the workflow in a structured, human-readable format
- Includes **pre-computed summary statistics** (average cost, owner coverage %, cost range)

**Why pre-compute statistics?** By calculating the average cost, coverage percentages, and ranges ourselves and including them in the prompt, we:
1. Reduce the chance of the LLM miscalculating math (a known weakness)
2. Give it clear baselines for outlier detection
3. Make the prompt self-contained — the LLM doesn't need to infer statistical context

**Alternative approaches considered:**
- **Function calling**: Could define tools that the LLM calls to report findings, but adds complexity without clear benefit for a one-shot analysis
- **Multi-turn conversation**: Could ask follow-up questions to refine findings, but adds latency and complexity. Single-shot is sufficient for structured input
- **Chain-of-thought then JSON**: Could ask for reasoning first, then JSON. Adds tokens and cost; the structured prompt already guides reasoning

### Error Handling (Three Layers)

```
Request → [1. Zod Input Validation] → [2. Gemini API Call + Error Catch] → [3. Zod Output Validation] → Response
              ↓ 400 Bad Request            ↓ 500/503 Server Error              ↓ 500 Parse Error
```

1. **Input validation** (Zod): Catches malformed requests before they reach the LLM, saving API cost
2. **API errors**: Network failures, rate limits, timeout handling, missing API key (503)
3. **Output validation** (Zod): Catches LLM responses that are valid JSON but don't match our Finding schema

---

## Diagram Rendering

### Why React Flow + dagre (Not Mermaid)

This was one of the most important decisions. The assignment specifically calls for rendering "activities and sequence lines" — but the quality of that rendering significantly impacts the demo impression.

| Option Considered | Pros | Cons | Verdict |
|-------------------|------|------|---------|
| **React Flow + dagre** ✅ | Interactive (zoom/pan); custom React nodes with rich metadata; programmatic highlighting; professional appearance; built-in controls | Requires layout library (dagre) since React Flow has no auto-layout; more code than Mermaid | **Selected** — interactivity and custom nodes make the demo significantly more impressive |
| **Mermaid.js** | Dead simple; one string → diagram; zero setup | Static SVG; can't highlight individual nodes; limited styling; no zoom/pan; looks "documentation-like" | Too static; can't support the "click finding → highlight node" feature |
| **D3.js** | Maximum flexibility; full control over every pixel | Enormous amount of code for graph layout + rendering; not React-native; would take days just for the diagram | Way too much work for a 2-day PoC |
| **Cytoscape.js** | Good graph library with built-in layouts | Not React-native; less ecosystem support; heavier bundle than needed | Viable but less ergonomic in a React app |
| **vis.js / vis-network** | Simple network graphs | Dated API; not maintained actively; limited customization | Not a modern choice |

**Decision rationale**: React Flow gives us **custom node components** (so each activity shows its title, owner, cost, and personnel directly on the node), **interactive zoom/pan**, and **programmatic control** (so we can highlight flagged nodes when the user clicks a finding). Mermaid can't do any of this. The tradeoff is needing dagre for layout, but that's a few lines of code.

### dagre for Auto-Layout

React Flow positions nodes wherever you tell it to — it doesn't compute layout. dagre is a directed graph layout algorithm that:
- Arranges nodes top-to-bottom (matching typical workflow flow direction)
- Handles branching (the Employee Offboarding workflow has parallel paths)
- Minimizes edge crossings automatically
- Runs in <1ms for workflows of this size

**Alternative**: Manual positioning with fixed coordinates. Works for demos but breaks when workflow structure changes or when you add the custom workflow input feature.

### Custom ActivityNode Component

Each node renders rich metadata directly on the card:
- **Title**: Primary activity name
- **Owner badge**: Shows owner name in a pill, or a red "⚠ No Owner" warning when missing
- **Cost chip**: Green pill showing `$XX` cost
- **Personnel avatars**: Circle initials (max 3 visible, with `+N` overflow indicator)

---

## UI/UX Decisions

### Split-Pane Layout (Diagram + Findings)

The app uses a horizontal split layout:
- **Left (~65%)**: Full-height interactive diagram with toolbar
- **Right (~35%)**: Findings panel that slides in after review, or empty state

**Why this layout?** It mirrors patterns from developer tools (VS Code, Figma, Linear) where users expect a canvas + inspector panel. Users can see both the diagram and findings simultaneously, and clicking a finding highlights the relevant node — creating a direct visual feedback loop.

**Alternative**: Tab-based layout (diagram tab / findings tab). Rejected because it forces context-switching; the whole point is seeing issues *in context* of the diagram.

### State Management

Simple `useState` + custom `useReview` hook. The review status follows a clear state machine:

```
idle → loading → success | error
         ↓ (on workflow switch)
        idle
```

### Dark Theme

Chose a dark theme with purple accents:
- Enterprise tooling trends toward dark UIs (GitHub, Linear, Vercel, Figma)
- Better contrast for the diagram visualization against the background
- Severity colors (red, amber, blue) are more visually distinct against dark backgrounds
- Feels premium and modern

### Loading, Error, and Empty States

All three states are handled explicitly:
- **Loading**: Semi-transparent blur overlay on the diagram + spinner + contextual text ("AI is reviewing 4 activities")
- **Error**: Rendered natively inside the right-side findings panel instead of a full-screen block, keeping the diagram fully visible
- **Empty/Idle**: Right panel shows a descriptive call-to-action
- **Success with no findings**: Special state showing "No Issues Found" (rare but handled)

---

## Tradeoffs & Path to Production

Because this is a time-boxed Proof of Concept, several features were intentionally excluded to focus on the core AI review experience. Below is a summary of these tradeoffs and what would be required to make this production-ready:

### What Was Excluded (and Why)

- **Authentication & Database**: Out of scope for a PoC. Currently, workflows are hardcoded in memory and findings are lost on page refresh. Production would require user accounts and a database to persist review history.
- **Custom Workflow Input**: The assignment focuses on reviewing workflows. A production version would allow users to upload JSON/YAML files or use a drag-and-drop visual editor to create their own processes.
- **Streaming Responses**: Waiting for the LLM to finish can take a few seconds. Production would stream the results to the UI as they are generated to improve perceived speed, but this adds significant parsing complexity for a PoC.
- **Testing & Rate Limiting**: As a local demo, there is no risk of API abuse, so rate limiting and comprehensive test suites were excluded to save time.

### Known Limitations

1. **Token Limits**: Very large workflows (e.g., 50+ activities) could exceed the LLM's context window. This would eventually require chunking or summarization logic.
2. **Single Model Dependency**: The PoC is hardcoded to use Google Gemini. A production system should use a model abstraction layer to support multiple providers.

### Suggestions for Enhancements

- **Diff View**: Let users compare findings between review runs to track improvement over time.
- **Annotation Mode**: Allow users to dismiss, acknowledge, or add comments to findings.
- **Auto-Fixes**: Generate specific workflow edits the user can apply with one click.
- **Ecosystem Integration**: Embed this review feature as a plugin directly inside existing workflow tools.
