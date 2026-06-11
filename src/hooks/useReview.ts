'use client';

import { useState, useCallback } from 'react';
import { Workflow, ReviewResponse, ReviewStatus } from '@/lib/types';

interface UseReviewReturn {
  status: ReviewStatus;
  data: ReviewResponse | null;
  error: string | null;
  runReview: (workflow: Workflow) => Promise<void>;
  reset: () => void;
}

export function useReview(): UseReviewReturn {
  const [status, setStatus] = useState<ReviewStatus>('idle');
  const [data, setData] = useState<ReviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setStatus('idle');
    setData(null);
    setError(null);
  }, []);

  const runReview = useCallback(async (workflow: Workflow) => {
    setStatus('loading');
    setError(null);
    setData(null);

    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(
          errorBody.error || `Review failed with status ${response.status}`,
        );
      }

      const result: ReviewResponse = await response.json();
      setData(result);
      setStatus('success');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(message);
      setStatus('error');
    }
  }, []);

  return { status, data, error, runReview, reset };
}
