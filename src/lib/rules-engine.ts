import { Workflow, Finding } from './types';
import { logger } from './logger';

/**
 * Deterministic rules engine for workflow analysis.
 *
 * These checks run instantly (no API call), cost nothing, and are
 * 100% reproducible. They handle the "obvious" issues that don't
 * require LLM reasoning:
 *
 * - missing_owner:      is owner field empty?
 * - missing_personnel:  is personnel array empty?
 * - missing_description: is description empty?
 * - orphaned_activity:  does the activity appear in any sequence line?
 * - cost_outlier:       is cost > 2x the average?
 * - missing_connection: does a mid-workflow node have only in OR only out edges?
 *
 * The LLM handles nuanced analysis: sequence gaps, bottlenecks,
 * resource overload, and general process improvement suggestions.
 */
export function runDeterministicRules(workflow: Workflow): Finding[] {
  const findings: Finding[] = [];
  let findingCounter = 0;

  const nextId = () => `rule_${++findingCounter}`;

  // Build connection maps for graph analysis
  const outgoing = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();
  const allActivityIds = new Set(workflow.activities.map((a) => a.id));

  // ── Pre-computation Phase ────────────────────────────────────────
  const connectedIds = new Set<string>();
  for (const seq of workflow.sequenceLines) {
    outgoing.set(seq.fromActivityId, [
      ...(outgoing.get(seq.fromActivityId) || []),
      seq.toActivityId,
    ]);
    incoming.set(seq.toActivityId, [
      ...(incoming.get(seq.toActivityId) || []),
      seq.fromActivityId,
    ]);
    connectedIds.add(seq.fromActivityId);
    connectedIds.add(seq.toActivityId);
  }

  // Pre-compute aggregate stats needed for rules
  let totalCost = 0;
  let activitiesWithCostCount = 0;
  let startNodesCount = 0;
  let endNodesCount = 0;

  for (const activity of workflow.activities) {
    if (activity.cost !== undefined && activity.cost !== null) {
      totalCost += activity.cost;
      activitiesWithCostCount++;
    }
    
    const hasOut = outgoing.has(activity.id);
    const hasIn = incoming.has(activity.id);
    if (hasOut && !hasIn) startNodesCount++;
    if (!hasOut && hasIn) endNodesCount++;
  }

  const avgCost = activitiesWithCostCount >= 2 ? totalCost / activitiesWithCostCount : null;

  // ── Single Pass Rule Execution ────────────────────────────────────
  for (const activity of workflow.activities) {
    
    // Rule 1: Missing Owner
    if (!activity.owner || activity.owner.trim() === '') {
      findings.push({
        id: nextId(),
        type: 'missing_owner',
        severity: 'critical',
        title: `Activity '${activity.title}' has no owner assigned`,
        description: `The activity "${activity.title}" (${activity.id}) does not have an owner. Every activity should have a clear owner to ensure accountability and avoid tasks falling through the cracks.`,
        activityIds: [activity.id],
        suggestion: `Assign a specific team or individual as the owner of "${activity.title}".`,
        source: 'rule',
      });
    }

    // Rule 2: Missing Personnel
    if (!activity.personnel || activity.personnel.length === 0) {
      findings.push({
        id: nextId(),
        type: 'missing_personnel',
        severity: 'warning',
        title: `Activity '${activity.title}' has no personnel listed`,
        description: `The activity "${activity.title}" (${activity.id}) has no personnel assigned. Without listed personnel, it's unclear who will execute this step.`,
        activityIds: [activity.id],
        suggestion: `List the people or roles responsible for executing "${activity.title}".`,
        source: 'rule',
      });
    }

    // Rule 3: Missing Description
    if (!activity.description || activity.description.trim() === '') {
      findings.push({
        id: nextId(),
        type: 'missing_description',
        severity: 'info',
        title: `Activity '${activity.title}' has no description`,
        description: `The activity "${activity.title}" (${activity.id}) lacks a description. Descriptions help team members understand what the step involves.`,
        activityIds: [activity.id],
        suggestion: `Add a clear description explaining what "${activity.title}" involves and any key requirements.`,
        source: 'rule',
      });
    }

    // Rule 4: Orphaned Activity
    if (!connectedIds.has(activity.id) && workflow.sequenceLines.length > 0) {
      findings.push({
        id: nextId(),
        type: 'orphaned_activity',
        severity: 'critical',
        title: `Activity '${activity.title}' is disconnected from the workflow`,
        description: `The activity "${activity.title}" (${activity.id}) has no incoming or outgoing connections. It exists in the workflow but is not part of any process flow.`,
        activityIds: [activity.id],
        suggestion: `Connect "${activity.title}" to the appropriate activities, or remove it if it's no longer needed.`,
        source: 'rule',
      });
    }

    // Rule 5: Cost Outlier
    if (avgCost !== null && activity.cost !== undefined && activity.cost !== null) {
      const ratio = activity.cost / avgCost;

      if (ratio > 3) {
        findings.push({
          id: nextId(),
          type: 'cost_outlier',
          severity: 'critical',
          title: `Activity '${activity.title}' cost ($${activity.cost}) is ${ratio.toFixed(1)}x the average`,
          description: `The cost of "${activity.title}" ($${activity.cost}) is ${ratio.toFixed(1)} times the workflow average of $${avgCost.toFixed(0)}. This is a significant deviation that warrants review.`,
          activityIds: [activity.id],
          suggestion: `Review the cost of "${activity.title}" — verify it's accurate and justified, or break it into smaller, more manageable steps.`,
          source: 'rule',
        });
      } else if (ratio > 2) {
        findings.push({
          id: nextId(),
          type: 'cost_outlier',
          severity: 'warning',
          title: `Activity '${activity.title}' cost ($${activity.cost}) is above average`,
          description: `The cost of "${activity.title}" ($${activity.cost}) is ${ratio.toFixed(1)} times the workflow average of $${avgCost.toFixed(0)}.`,
          activityIds: [activity.id],
          suggestion: `Consider whether the cost of "${activity.title}" can be reduced, or document why it's higher than other steps.`,
          source: 'rule',
        });
      }
    }

    // Rule 6: Missing Connection (dead-end / no-source)
    if (connectedIds.has(activity.id)) {
      const hasOutgoing = outgoing.has(activity.id);
      const hasIncoming = incoming.has(activity.id);

      if (hasOutgoing && !hasIncoming && startNodesCount > 1) {
        findings.push({
          id: nextId(),
          type: 'missing_connection',
          severity: 'warning',
          title: `Activity '${activity.title}' has no incoming connection`,
          description: `"${activity.title}" (${activity.id}) has outgoing connections but nothing flows into it. This may indicate a missing connection from a prior step.`,
          activityIds: [activity.id],
          suggestion: `Check if "${activity.title}" should receive input from another activity.`,
          source: 'rule',
        });
      } else if (!hasOutgoing && hasIncoming && endNodesCount > 1) {
        findings.push({
          id: nextId(),
          type: 'missing_connection',
          severity: 'warning',
          title: `Activity '${activity.title}' has no outgoing connection`,
          description: `"${activity.title}" (${activity.id}) receives input but doesn't lead anywhere. This could be a dead-end in the process.`,
          activityIds: [activity.id],
          suggestion: `Determine if "${activity.title}" should connect to a subsequent step or if it's the intended endpoint.`,
          source: 'rule',
        });
      }
    }
  }

  // Sort by severity: critical → warning → info
  const severityOrder = { critical: 0, warning: 1, info: 2 };
  findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  logger.info('Deterministic rules complete', {
    totalFindings: findings.length,
    severityCounts: {
      critical: findings.filter((f) => f.severity === 'critical').length,
      warning: findings.filter((f) => f.severity === 'warning').length,
      info: findings.filter((f) => f.severity === 'info').length,
    },
  });

  return findings;
}
