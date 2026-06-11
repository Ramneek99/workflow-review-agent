'use client';

import React from 'react';
import './ReviewButton.css';

interface ReviewButtonProps {
  onClick: () => void;
  isLoading: boolean;
  disabled?: boolean;
}

export default function ReviewButton({
  onClick,
  isLoading,
  disabled,
}: ReviewButtonProps) {
  return (
    <button
      className={`review-button ${isLoading ? 'review-button--loading' : ''}`}
      onClick={onClick}
      disabled={isLoading || disabled}
    >
      {isLoading ? (
        <>
          <span className="review-button__spinner" />
          <span>Analyzing workflow…</span>
        </>
      ) : (
        <>
          <svg
            className="review-button__icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          <span>Run AI Review</span>
        </>
      )}
    </button>
  );
}
