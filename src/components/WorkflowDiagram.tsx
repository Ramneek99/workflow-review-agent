'use client';

import React, { useMemo, useCallback } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Background,
  Controls,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  MarkerType,
} from 'reactflow';
import dagre from '@dagrejs/dagre';
import 'reactflow/dist/style.css';
import { Workflow, Finding } from '@/lib/types';
import { ActivityNode, ActivityNodeData } from './ActivityNode';
import './WorkflowDiagram.css';

const nodeTypes = { activity: ActivityNode };

const NODE_WIDTH = 240;
const NODE_HEIGHT = 120;

/**
 * Uses dagre to compute an automatic top-to-bottom layout for the graph.
 */
function getLayoutedElements(
  nodes: Node<ActivityNodeData>[],
  edges: Edge[],
): { nodes: Node<ActivityNodeData>[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', nodesep: 60, ranksep: 80 });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  dagre.layout(g);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = g.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - NODE_HEIGHT / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}

interface WorkflowDiagramProps {
  workflow: Workflow;
  findings: Finding[];
  highlightedActivityIds: string[];
}

export default function WorkflowDiagram({
  workflow,
  findings,
  highlightedActivityIds,
}: WorkflowDiagramProps) {
  // Build a severity map: activityId -> highest severity
  const severityMap = useMemo(() => {
    const map = new Map<string, 'critical' | 'warning' | 'info'>();
    const severityOrder = { critical: 3, warning: 2, info: 1 };

    findings.forEach((f) => {
      f.activityIds.forEach((id) => {
        const current = map.get(id);
        if (
          !current ||
          severityOrder[f.severity] > severityOrder[current]
        ) {
          map.set(id, f.severity);
        }
      });
    });

    return map;
  }, [findings]);

  // Build React Flow nodes and edges
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    const nodes: Node<ActivityNodeData>[] = workflow.activities.map(
      (activity) => ({
        id: activity.id,
        type: 'activity',
        position: { x: 0, y: 0 }, // Will be overwritten by dagre
        data: {
          activity,
          severity: severityMap.get(activity.id) ?? null,
          isHighlighted: highlightedActivityIds.includes(activity.id),
        },
      }),
    );

    const edges: Edge[] = workflow.sequenceLines.map((seq) => ({
      id: seq.id,
      source: seq.fromActivityId,
      target: seq.toActivityId,
      type: 'smoothstep',
      animated: true,
      style: { stroke: 'var(--color-edge)', strokeWidth: 2 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: 'var(--color-edge)',
        width: 20,
        height: 20,
      },
      label: seq.label,
      labelStyle: {
        fontSize: 11,
        fill: 'var(--color-text-secondary)',
        fontFamily: 'var(--font-sans)',
      },
    }));

    return getLayoutedElements(nodes, edges);
  }, [workflow, severityMap, highlightedActivityIds]);

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const onInit = useCallback((reactFlowInstance: any) => {
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 500 });
    }, 100);
  }, []);

  return (
    <div className="workflow-diagram">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onInit={onInit}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--color-dots)"
        />
        <Controls
          showInteractive={false}
          className="diagram-controls"
        />
      </ReactFlow>
    </div>
  );
}
