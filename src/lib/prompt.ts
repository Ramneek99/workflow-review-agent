import { Workflow } from './types';
import { SYSTEM_PROMPT } from './prompt-template';

/**
 * Builds the prompt pair (system + user) for the LLM review.
 *
 * The system prompt (static instructions) lives in prompt-template.ts.
 * This file handles the dynamic part: formatting the workflow data
 * and computing summary statistics for the user prompt.
 */
export function buildReviewPrompt(workflow: Workflow): {
  system: string;
  user: string;
} {
  const activitiesWithCost = workflow.activities.filter(
    (a) => a.cost !== undefined,
  );

  const costRange = activitiesWithCost.length > 0
    ? `$${Math.min(...activitiesWithCost.map((a) => a.cost!))} – $${Math.max(...activitiesWithCost.map((a) => a.cost!))}`
    : '(no costs defined)';

  const averageCost = activitiesWithCost.length > 0
    ? '$' + (
        activitiesWithCost.reduce((sum, a) => sum + a.cost!, 0) /
        activitiesWithCost.length
      ).toFixed(2)
    : '(no costs defined)';

  const user = `Please analyze the following workflow and return your findings as JSON.

## Workflow: "${workflow.name}" (ID: ${workflow.id})

### Activities:
${workflow.activities
  .map(
    (a, i) => `
${i + 1}. **${a.title}** (ID: ${a.id})
   - Description: ${a.description || '(none)'}
   - Owner: ${a.owner || '(none)'}
   - Cost: ${a.cost !== undefined ? '$' + a.cost : '(not specified)'}
   - Personnel: ${a.personnel?.length ? a.personnel.join(', ') : '(none)'}
   - Duration: ${a.duration || '(not specified)'}
   - Resources: ${a.resources?.length ? a.resources.join(', ') : '(none)'}`,
  )
  .join('\n')}

### Sequence Lines (connections between activities):
${
  workflow.sequenceLines.length > 0
    ? workflow.sequenceLines
        .map(
          (s) =>
            `- ${s.id}: ${s.fromActivityId} → ${s.toActivityId}${s.label ? ` (${s.label})` : ''}`,
        )
        .join('\n')
    : '(no sequence lines defined)'
}

### Summary Statistics:
- Total activities: ${workflow.activities.length}
- Total connections: ${workflow.sequenceLines.length}
- Activities with owners: ${workflow.activities.filter((a) => a.owner).length}/${workflow.activities.length}
- Activities with personnel: ${workflow.activities.filter((a) => a.personnel?.length).length}/${workflow.activities.length}
- Cost range: ${costRange}
- Average cost: ${averageCost}

Please return your analysis as JSON.`;

  return { system: SYSTEM_PROMPT, user };
}
