import { NextRequest, NextResponse } from 'next/server';
import { WorkflowSchema } from '@/lib/schemas';
import { analyzeWorkflow } from '@/lib/openai';
import { runDeterministicRules } from '@/lib/rules-engine';
import { ReviewResponse, ReviewError } from '@/lib/types';
import { logger } from '@/lib/logger';

export const maxDuration = 60; // Allow up to 60 seconds for LLM response

export async function POST(request: NextRequest) {
  const requestId = `req_${Date.now()}`;
  logger.info('Review request received', { requestId });

  try {
    // 1. Parse request body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      logger.warn('Invalid JSON in request body', { requestId });
      return NextResponse.json<ReviewError>(
        { error: 'Invalid JSON in request body.' },
        { status: 400 },
      );
    }

    // 2. Extract and validate workflow
    const { workflow } = body as { workflow: unknown };

    if (!workflow) {
      logger.warn('Missing workflow field', { requestId });
      return NextResponse.json<ReviewError>(
        { error: 'Missing "workflow" field in request body.' },
        { status: 400 },
      );
    }

    const validated = WorkflowSchema.safeParse(workflow);

    if (!validated.success) {
      const details = validated.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ');
      logger.warn('Workflow validation failed', { requestId, details });
      return NextResponse.json<ReviewError>(
        { error: 'Invalid workflow data.', details },
        { status: 400 },
      );
    }

    logger.info('Workflow validated', {
      requestId,
      workflowId: validated.data.id,
      workflowName: validated.data.name,
      activityCount: validated.data.activities.length,
    });

    // 3. Run deterministic rules (instant, free, 100% reliable)
    const ruleStartTime = Date.now();
    const ruleFindings = runDeterministicRules(validated.data);
    const ruleDuration = Date.now() - ruleStartTime;

    logger.info('Rule engine complete', {
      requestId,
      findingsCount: ruleFindings.length,
      durationMs: ruleDuration,
    });

    // 4. Call LLM for nuanced analysis (slow, costs tokens, but insightful)
    const llmStartTime = Date.now();
    const llmResult = await analyzeWorkflow(validated.data);
    const llmDuration = Date.now() - llmStartTime;

    // Tag LLM findings with source
    const llmFindings = llmResult.findings.map((f) => ({
      ...f,
      source: 'llm' as const,
    }));

    logger.info('LLM analysis complete', {
      requestId,
      model: llmResult.model,
      totalTokens: llmResult.totalTokens,
      llmFindingsCount: llmFindings.length,
      durationMs: llmDuration,
    });

    // 5. Merge findings: rules first (instant), then LLM (nuanced)
    // Re-number IDs to be sequential across both sources
    const allFindings = [...ruleFindings, ...llmFindings].map((f, i) => ({
      ...f,
      id: `finding_${i + 1}`,
    }));

    // Sort by severity: critical → warning → info
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    allFindings.sort(
      (a, b) => severityOrder[a.severity] - severityOrder[b.severity],
    );

    logger.info('Review complete', {
      requestId,
      totalFindings: allFindings.length,
      ruleFindings: ruleFindings.length,
      llmFindings: llmFindings.length,
      totalDurationMs: ruleDuration + llmDuration,
    });

    // 6. Return structured response
    const response: ReviewResponse = {
      findings: allFindings,
      summary: llmResult.summary,
      metadata: {
        model: llmResult.model,
        totalTokens: llmResult.totalTokens,
        timestamp: new Date().toISOString(),
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred.';

    logger.error('Review API error', {
      requestId,
      error: message,
      stack: error instanceof Error ? error.stack : undefined,
    });

    // Check for specific error types
    if (message.includes('GEMINI_API_KEY')) {
      return NextResponse.json<ReviewError>(
        { error: message },
        { status: 503 },
      );
    }

    return NextResponse.json<ReviewError>(
      { error: 'Failed to analyze workflow.', details: message },
      { status: 500 },
    );
  }
}
