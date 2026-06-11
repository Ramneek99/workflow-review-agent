import { GoogleGenAI } from '@google/genai';
import { Workflow, Finding } from './types';
import { LLMResponseSchema } from './schemas';
import { buildReviewPrompt } from './prompt';
import { logger } from './logger';

const MODEL = 'gemini-2.5-flash';

/**
 * Calls the Google Gemini API with the workflow analysis prompt and returns
 * validated, structured findings.
 */
export async function analyzeWorkflow(workflow: Workflow): Promise<{
  findings: Finding[];
  summary: string;
  model: string;
  totalTokens: number;
}> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    logger.error('GEMINI_API_KEY is not set');
    throw new Error(
      'GEMINI_API_KEY is not set. Please add it to your .env.local file.',
    );
  }

  logger.info('Building prompt', {
    workflowId: workflow.id,
    workflowName: workflow.name,
    activityCount: workflow.activities.length,
    sequenceLineCount: workflow.sequenceLines.length,
  });

  const ai = new GoogleGenAI({ apiKey });
  const { system, user } = buildReviewPrompt(workflow);

  logger.info('Prompt built', {
    systemPromptLength: system.length,
    userPromptLength: user.length,
    totalPromptChars: system.length + user.length,
  });

  logger.info('Calling Gemini API', { model: MODEL, temperature: 0.3 });
  const startTime = Date.now();

  let response;
  try {
    response = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: 'user',
          parts: [{ text: user }],
        },
      ],
      config: {
        systemInstruction: system,
        responseMimeType: 'application/json',
        temperature: 0.3,
        maxOutputTokens: 4096,
      },
    });
  } catch (apiError) {
    const duration = Date.now() - startTime;
    logger.error('Gemini API call failed', {
      error: apiError instanceof Error ? apiError.message : String(apiError),
      durationMs: duration,
      model: MODEL,
    });
    throw apiError;
  }

  const duration = Date.now() - startTime;
  logger.info('Gemini API response received', {
    durationMs: duration,
    promptTokens: response.usageMetadata?.promptTokenCount,
    completionTokens: response.usageMetadata?.candidatesTokenCount,
    totalTokens: response.usageMetadata
      ? (response.usageMetadata.promptTokenCount ?? 0) +
        (response.usageMetadata.candidatesTokenCount ?? 0)
      : 0,
  });

  const rawContent = response.text;

  if (!rawContent) {
    logger.error('LLM returned empty response', { durationMs: duration });
    throw new Error('LLM returned an empty response.');
  }

  logger.info('Raw LLM response', {
    responseLength: rawContent.length,
    preview: rawContent.slice(0, 200),
  });

  // Parse the JSON response
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawContent);
    logger.info('JSON parsed successfully');
  } catch {
    logger.error('Failed to parse LLM response as JSON', {
      rawContent: rawContent.slice(0, 500),
    });
    throw new Error(
      `Failed to parse LLM response as JSON: ${rawContent.slice(0, 200)}...`,
    );
  }

  // Validate against our Zod schema
  const validated = LLMResponseSchema.safeParse(parsed);

  if (!validated.success) {
    logger.error('LLM response validation failed', {
      issues: validated.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
    throw new Error(
      `LLM response did not match expected schema: ${validated.error.issues.map((i) => i.message).join(', ')}`,
    );
  }

  logger.info('Response validated successfully', {
    findingsCount: validated.data.findings.length,
    severityCounts: {
      critical: validated.data.findings.filter((f) => f.severity === 'critical').length,
      warning: validated.data.findings.filter((f) => f.severity === 'warning').length,
      info: validated.data.findings.filter((f) => f.severity === 'info').length,
    },
    summaryPreview: validated.data.summary.slice(0, 100),
  });

  const totalTokens = response.usageMetadata
    ? (response.usageMetadata.promptTokenCount ?? 0) +
      (response.usageMetadata.candidatesTokenCount ?? 0)
    : 0;

  return {
    findings: validated.data.findings.map((f) => ({ ...f, source: 'llm' as const })),
    summary: validated.data.summary,
    model: MODEL,
    totalTokens,
  };
}
