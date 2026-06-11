import { z } from 'zod';

// ── Workflow Input Schemas ────────────────────────────────────────

export const ActivitySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  owner: z.string().optional(),
  cost: z.number().optional(),
  personnel: z.array(z.string()).optional(),
  duration: z.string().optional(),
  resources: z.array(z.string()).optional(),
});

export const SequenceLineSchema = z.object({
  id: z.string().min(1),
  fromActivityId: z.string().min(1),
  toActivityId: z.string().min(1),
  label: z.string().optional(),
});

export const WorkflowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  activities: z.array(ActivitySchema).min(1, 'Workflow must have at least one activity'),
  sequenceLines: z.array(SequenceLineSchema),
});

// ── LLM Response Schemas ──────────────────────────────────────────

export const FindingSchema = z.object({
  id: z.string(),
  type: z.enum([
    'missing_owner',
    'missing_personnel',
    'missing_description',
    'cost_outlier',
    'orphaned_activity',
    'sequence_gap',
    'resource_overload',
    'bottleneck',
    'missing_connection',
    'duplicate_activity',
    'general',
  ]),
  severity: z.enum(['critical', 'warning', 'info']),
  title: z.string(),
  description: z.string(),
  activityIds: z.array(z.string()),
  suggestion: z.string(),
  source: z.enum(['rule', 'llm']).optional(), // Optional: added by the API route, not by the LLM
});

export const LLMResponseSchema = z.object({
  findings: z.array(FindingSchema),
  summary: z.string(),
});
