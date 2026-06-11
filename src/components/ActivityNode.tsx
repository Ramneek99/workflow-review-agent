'use client';

import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import { Activity } from '@/lib/types';
import './ActivityNode.css';

export interface ActivityNodeData {
  activity: Activity;
  severity?: 'critical' | 'warning' | 'info' | null;
  isHighlighted?: boolean;
}

function ActivityNodeComponent({ data }: NodeProps<ActivityNodeData>) {
  const { activity, severity, isHighlighted } = data;
  const hasOwner = !!activity.owner;
  const hasPersonnel = activity.personnel && activity.personnel.length > 0;

  return (
    <div
      className={`activity-node ${severity ? `activity-node--${severity}` : ''} ${isHighlighted ? 'activity-node--highlighted' : ''}`}
    >
      <Handle type="target" position={Position.Top} className="activity-handle" />

      <div className="activity-node__header">
        <span className="activity-node__title">{activity.title}</span>
        {severity && (
          <span className={`activity-node__badge activity-node__badge--${severity}`}>
            {severity === 'critical' ? '!' : severity === 'warning' ? '⚠' : 'i'}
          </span>
        )}
      </div>

      <div className="activity-node__meta">
        {hasOwner ? (
          <span className="activity-node__owner">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            {activity.owner}
          </span>
        ) : (
          <span className="activity-node__owner activity-node__owner--missing">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
              <line x1="2" y1="2" x2="22" y2="22" />
            </svg>
            No Owner
          </span>
        )}

        {activity.cost !== undefined && (
          <span className="activity-node__cost">
            ${activity.cost}
          </span>
        )}
      </div>

      {hasPersonnel && (
        <div className="activity-node__personnel">
          {activity.personnel!.slice(0, 3).map((p, i) => (
            <span key={i} className="activity-node__person-chip">
              {p.charAt(0)}
            </span>
          ))}
          {activity.personnel!.length > 3 && (
            <span className="activity-node__person-chip activity-node__person-chip--more">
              +{activity.personnel!.length - 3}
            </span>
          )}
        </div>
      )}

      <Handle type="source" position={Position.Bottom} className="activity-handle" />
    </div>
  );
}

export const ActivityNode = memo(ActivityNodeComponent);
