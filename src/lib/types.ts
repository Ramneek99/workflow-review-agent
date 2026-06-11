// ── Workflow Domain Types ──────────────────────────────────────────

export interface Activity {
  id: string;
  title: string;
  description?: string;
  owner?: string;
  cost?: number;
  personnel?: string[];
  duration?: string;
  resources?: string[];
}

export interface SequenceLine {
  id: string;
  fromActivityId: string;
  toActivityId: string;
  label?: string;
}

export interface Workflow {
  id: string;
  name: string;
  activities: Activity[];
  sequenceLines: SequenceLine[];
}

// ── AI Review Types ───────────────────────────────────────────────

export type FindingSeverity = 'critical' | 'warning' | 'info';

export type FindingType =
  | 'missing_owner'
  | 'missing_personnel'
  | 'missing_description'
  | 'cost_outlier'
  | 'orphaned_activity'
  | 'sequence_gap'
  | 'resource_overload'
  | 'bottleneck'
  | 'missing_connection'
  | 'duplicate_activity'
  | 'general';

export interface Finding {
  id: string;
  type: FindingType;
  severity: FindingSeverity;
  title: string;
  description: string;
  activityIds: string[];
  suggestion: string;
  source: 'rule' | 'llm'; // Whether this finding came from deterministic rules or the LLM
}

export interface ReviewResponse {
  findings: Finding[];
  summary: string;
  metadata: {
    model: string;
    totalTokens: number;
    timestamp: string;
  };
}

export interface ReviewError {
  error: string;
  details?: string;
}

// ── UI State Types ────────────────────────────────────────────────

export type ReviewStatus = 'idle' | 'loading' | 'success' | 'error';
