'use client';

import React from 'react';
import { Workflow } from '@/lib/types';
import './WorkflowSelector.css';

interface WorkflowSelectorProps {
  workflows: Workflow[];
  selectedId: string;
  onChange: (id: string) => void;
}

export default function WorkflowSelector({
  workflows,
  selectedId,
  onChange,
}: WorkflowSelectorProps) {
  return (
    <div className="workflow-selector">
      <label className="workflow-selector__label" htmlFor="workflow-select">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <polyline points="14,2 14,8 20,8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
        Workflow
      </label>
      <select
        id="workflow-select"
        className="workflow-selector__select"
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
      >
        {workflows.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name} ({w.activities.length} steps)
          </option>
        ))}
      </select>
    </div>
  );
}
