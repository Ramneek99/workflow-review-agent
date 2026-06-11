'use client';

import React from 'react';
import { Finding, FindingSeverity } from '@/lib/types';
import './FindingsPanel.css';

interface FindingsPanelProps {
  findings: Finding[];
  summary: string | null;
  metadata: { model: string; totalTokens: number; timestamp: string } | null;
  onFindingClick: (activityIds: string[]) => void;
  highlightedFindingIds: string[];
}

const severityConfig: Record<
  FindingSeverity,
  { label: string; icon: string; className: string }
> = {
  critical: { label: 'Critical', icon: '🔴', className: 'critical' },
  warning: { label: 'Warning', icon: '🟡', className: 'warning' },
  info: { label: 'Info', icon: '🔵', className: 'info' },
};

const typeLabels: Record<string, string> = {
  missing_owner: 'Missing Owner',
  missing_personnel: 'Missing Personnel',
  missing_description: 'Missing Description',
  cost_outlier: 'Cost Outlier',
  orphaned_activity: 'Orphaned Activity',
  sequence_gap: 'Sequence Gap',
  resource_overload: 'Resource Overload',
  bottleneck: 'Bottleneck',
  missing_connection: 'Missing Connection',
  duplicate_activity: 'Duplicate Activity',
  general: 'General',
};

export default function FindingsPanel({
  findings,
  summary,
  metadata,
  onFindingClick,
  highlightedFindingIds,
}: FindingsPanelProps) {
  const criticalCount = findings.filter((f) => f.severity === 'critical').length;
  const warningCount = findings.filter((f) => f.severity === 'warning').length;
  const infoCount = findings.filter((f) => f.severity === 'info').length;

  // Group findings by severity
  const grouped = {
    critical: findings.filter((f) => f.severity === 'critical'),
    warning: findings.filter((f) => f.severity === 'warning'),
    info: findings.filter((f) => f.severity === 'info'),
  };

  return (
    <div className="findings-panel">
      <div className="findings-panel__header">
        <h2 className="findings-panel__title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 11l3 3L22 4" />
            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
          </svg>
          Review Findings
        </h2>
        <span className="findings-panel__count">{findings.length} findings</span>
      </div>

      {/* Summary stats */}
      <div className="findings-panel__stats">
        <div className="stat stat--critical">
          <span className="stat__count">{criticalCount}</span>
          <span className="stat__label">Critical</span>
        </div>
        <div className="stat stat--warning">
          <span className="stat__count">{warningCount}</span>
          <span className="stat__label">Warnings</span>
        </div>
        <div className="stat stat--info">
          <span className="stat__count">{infoCount}</span>
          <span className="stat__label">Info</span>
        </div>
      </div>

      {/* AI Summary */}
      {summary && (
        <div className="findings-panel__summary">
          <div className="findings-panel__summary-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            AI Summary
          </div>
          <p>{summary}</p>
        </div>
      )}

      {/* Findings list */}
      <div className="findings-panel__list">
        {(['critical', 'warning', 'info'] as FindingSeverity[]).map((severity) => {
          const items = grouped[severity];
          if (items.length === 0) return null;

          return (
            <div key={severity} className="findings-group">
              <div className={`findings-group__header findings-group__header--${severity}`}>
                <span>{severityConfig[severity].icon}</span>
                <span>{severityConfig[severity].label}</span>
                <span className="findings-group__count">{items.length}</span>
              </div>

              {items.map((finding) => (
                <button
                  key={finding.id}
                  className={`finding-card finding-card--${severity} ${
                    highlightedFindingIds.includes(finding.id) ? 'finding-card--active' : ''
                  }`}
                  onClick={() => onFindingClick(finding.activityIds)}
                >
                  <div className="finding-card__top">
                    <span className="finding-card__type">
                      {typeLabels[finding.type] || finding.type}
                    </span>
                    <span className={`finding-card__source finding-card__source--${finding.source || 'llm'}`}>
                      {finding.source === 'rule' ? '⚡ Rule' : '✨ AI'}
                    </span>
                  </div>
                  <h3 className="finding-card__title">{finding.title}</h3>
                  <p className="finding-card__desc">{finding.description}</p>
                  <div className="finding-card__suggestion">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 16v-4M12 8h.01" />
                    </svg>
                    {finding.suggestion}
                  </div>
                  {finding.activityIds.length > 0 && (
                    <div className="finding-card__activities">
                      {finding.activityIds.map((id) => (
                        <span key={id} className="finding-card__activity-tag">
                          {id}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      {/* Metadata footer */}
      {metadata && (
        <div className="findings-panel__footer">
          <span>Model: {metadata.model}</span>
          <span>•</span>
          <span>{metadata.totalTokens} tokens</span>
          <span>•</span>
          <span>{new Date(metadata.timestamp).toLocaleTimeString()}</span>
        </div>
      )}
    </div>
  );
}
