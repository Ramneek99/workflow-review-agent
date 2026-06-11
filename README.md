# Zenda — AI-Assisted Workflow Review

An AI-powered proof of concept that analyzes enterprise workflow diagrams and surfaces structured findings to help teams improve their operational processes.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![React Flow](https://img.shields.io/badge/React%20Flow-11-purple)
![Gemini](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4)

## Quick Start

### Prerequisites

- **Node.js 18+** — [Download](https://nodejs.org/)
- **Google Gemini API Key** — [Get one](https://aistudio.google.com/apikey)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure your API key
# Edit .env.local and replace the placeholder with your actual key
echo 'GEMINI_API_KEY=your-key-here' > .env.local

# 3. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How It Works

1. **Select a workflow** from the dropdown (3 sample workflows included)
2. **View the diagram** — activities are rendered as interactive nodes with metadata (owner, cost, personnel)
3. **Click "Run AI Review"** — analyzes the workflow using a hybrid engine (Deterministic Rules + Gemini 2.5 Flash)
4. **Review findings** — categorized by severity (Critical, Warning, Info) in the right panel
5. **Click a finding** to highlight the affected node(s) in the diagram

## Project Structure

```
src/
├── app/
│   ├── layout.tsx           # Root layout, metadata
│   ├── page.tsx             # Main page (assembles all components)
│   ├── globals.css          # Design system (tokens, layout, states)
│   └── api/review/
│       └── route.ts         # POST /api/review endpoint
├── components/
│   ├── WorkflowDiagram.tsx  # React Flow diagram with dagre auto-layout
│   ├── ActivityNode.tsx     # Custom node showing metadata + severity
│   ├── FindingsPanel.tsx    # Findings display with severity groups
│   ├── ReviewButton.tsx     # AI review trigger button
│   └── WorkflowSelector.tsx # Workflow dropdown selector
├── lib/
│   ├── types.ts             # TypeScript type definitions
│   ├── schemas.ts           # Zod validation schemas (input + output)
│   ├── prompt.ts            # LLM prompt construction
│   ├── rules-engine.ts      # Deterministic checks (cost, orphans, owners)
│   ├── openai.ts            # Gemini client + response parsing
│   └── sample-workflows.ts  # 3 sample workflows with seeded issues
└── hooks/
    └── useReview.ts         # Custom hook for review API state
```

## Sample Workflows

| Workflow | Activities | Seeded Issues |
|----------|-----------|---------------|
| New Contractor Onboarding | 4 | Missing owners, cost outlier ($305), missing personnel |
| Invoice Approval Process | 7 | Orphaned activity, missing owner, empty description, cost outlier |
| Employee Offboarding | 8 | Parallel paths, orphaned node, cost outlier, multiple missing owners |

## API Reference

### `POST /api/review`

**Request:**
```json
{
  "workflow": {
    "id": "workflow_001",
    "name": "My Workflow",
    "activities": [...],
    "sequenceLines": [...]
  }
}
```

**Response (200):**
```json
{
  "findings": [
    {
      "id": "finding_1",
      "type": "missing_owner",
      "severity": "critical",
      "title": "Step 2 has no assigned owner",
      "description": "...",
      "activityIds": ["step_2"],
      "suggestion": "..."
    }
  ],
  "summary": "Overall assessment of the workflow...",
  "metrics": {
    "totalFindings": 7,
    "ruleFindings": 5,
    "llmFindings": 2,
    "durationMs": 10164
  }
}
```

**Error responses:** `400` (invalid input), `500` (LLM error), `503` (missing API key)

## Tech Stack Decisions

| Choice | Why | Alternatives Considered |
|--------|-----|------------------------|
| **Next.js** | Full-stack in one project; shared types; API key stays server-side | Express+Vite, pure client-side |
| **React Flow** | Interactive diagram; custom nodes; zoom/pan; node highlighting | Mermaid.js (static), D3.js (too much code), Cytoscape.js |
| **Gemini 2.5 Flash** | Native JSON output; fast inference; free tier; strong analysis | GPT-4o, Claude 3.5 |
| **Zod** | Input + output validation; TypeScript inference; detailed errors | Manual validation, io-ts |
| **dagre** | Auto graph layout; handles branching; <1ms for small workflows | Manual positioning, Elk.js |

For detailed rationale, tradeoffs, and future improvements, see [DOCUMENTATION.md](./DOCUMENTATION.md).
