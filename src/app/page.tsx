'use client';

import React, { useState, useCallback } from 'react';
import WorkflowDiagram from '@/components/WorkflowDiagram';
import FindingsPanel from '@/components/FindingsPanel';
import ReviewButton from '@/components/ReviewButton';
import WorkflowSelector from '@/components/WorkflowSelector';
import { useReview } from '@/hooks/useReview';
import { sampleWorkflows, getWorkflowById } from '@/lib/sample-workflows';

export default function Home() {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState(
    sampleWorkflows[0].id,
  );
  const [highlightedActivityIds, setHighlightedActivityIds] = useState<
    string[]
  >([]);

  const { status, data, error, runReview, reset } = useReview();

  const selectedWorkflow = getWorkflowById(selectedWorkflowId)!;

  // Reset findings when switching workflows
  const handleWorkflowChange = useCallback(
    (id: string) => {
      setSelectedWorkflowId(id);
      setHighlightedActivityIds([]);
      reset();
    },
    [reset],
  );

  // Trigger AI review
  const handleRunReview = useCallback(() => {
    setHighlightedActivityIds([]);
    runReview(selectedWorkflow);
  }, [runReview, selectedWorkflow]);

  // Highlight activities when clicking a finding
  const handleFindingClick = useCallback((activityIds: string[]) => {
    setHighlightedActivityIds((prev) =>
      JSON.stringify(prev) === JSON.stringify(activityIds) ? [] : activityIds,
    );
  }, []);

  // Clear error
  const handleDismissError = useCallback(() => {
    reset();
  }, [reset]);

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="app-header__left">
          <div className="app-header__brand">
            <div className="app-header__logo">Z</div>
            <div>
              <div className="app-header__title">Zenda</div>
              <div className="app-header__subtitle">
                AI Workflow Review
              </div>
            </div>
          </div>

          <div className="app-header__divider" />

          <WorkflowSelector
            workflows={sampleWorkflows}
            selectedId={selectedWorkflowId}
            onChange={handleWorkflowChange}
          />
        </div>

        <div className="app-header__right">
          <ReviewButton
            onClick={handleRunReview}
            isLoading={status === 'loading'}
          />
        </div>
      </header>


      {/* Main content */}
      <main className="app-content">
        {/* Diagram area */}
        <div className="diagram-area">
          <div className="diagram-area__toolbar">
            <div className="diagram-area__info">
              <div className="diagram-area__stat">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                </svg>
                {selectedWorkflow.activities.length} Activities
              </div>
              <div className="diagram-area__stat">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
                {selectedWorkflow.sequenceLines.length} Connections
              </div>
            </div>
          </div>

          <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>
            <WorkflowDiagram
              key={selectedWorkflowId} // Force re-render on workflow change
              workflow={selectedWorkflow}
              findings={data?.findings ?? []}
              highlightedActivityIds={highlightedActivityIds}
            />
          </div>
        </div>

        {/* Right panel: loading / error / findings / empty */}
        {status === 'loading' ? (
          <div className="findings-empty">
            <div className="loading-panel__spinner" />
            <div className="findings-empty__title">Analyzing Workflow…</div>
            <div className="findings-empty__desc">
              AI is reviewing {selectedWorkflow.activities.length} activities
              and {selectedWorkflow.sequenceLines.length} connections
            </div>
            <div className="loading-panel__steps">
              <div className="loading-panel__step loading-panel__step--done">✓ Workflow validated</div>
              <div className="loading-panel__step loading-panel__step--done">✓ Prompt constructed</div>
              <div className="loading-panel__step loading-panel__step--active">⏳ Waiting for Gemini…</div>
              <div className="loading-panel__step">○ Parse & validate response</div>
            </div>
          </div>
        ) : status === 'error' ? (
          <div className="findings-empty">
            <div className="findings-empty__icon">⚠️</div>
            <div className="findings-empty__title">Review Failed</div>
            <div className="findings-empty__desc">{error}</div>
            <button className="retry-button" onClick={handleRunReview}>
              Try Again
            </button>
          </div>
        ) : data && data.findings.length > 0 ? (
          <FindingsPanel
            findings={data.findings}
            summary={data.summary}
            metadata={data.metadata}
            onFindingClick={handleFindingClick}
            highlightedFindingIds={[]}
          />
        ) : (
          <div className="findings-empty">
            <div className="findings-empty__icon">
              {status === 'success' ? '✅' : '🔍'}
            </div>
            <div className="findings-empty__title">
              {status === 'success'
                ? 'No Issues Found'
                : 'Review Findings'}
            </div>
            <div className="findings-empty__desc">
              {status === 'success'
                ? 'The AI review found no issues with this workflow. Great job!'
                : 'Click "Run AI Review" to analyze this workflow for potential issues, missing data, and optimization opportunities.'}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
