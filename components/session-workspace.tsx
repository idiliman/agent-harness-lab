"use client";

import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentNode } from "@/components/agent-node";
import { AgentSettingsPanel } from "@/components/agent-settings-panel";
import { EdgeContextFilterPanel } from "@/components/edge-context-filter-panel";
import { ConversationPanel } from "@/components/conversation-panel";
import { createAgentNode } from "@/lib/graph/defaults";
import { applyEntryAgentMarker } from "@/lib/graph/entry-agent";
import { fetchSessionGraph, saveSessionGraph } from "@/lib/graph/api";
import type { AgentGraphNode, HandoffGraphEdge, SessionGraph } from "@/lib/graph/types";
import type { CanvasStreamMetadata } from "@/lib/canvas/observability";
import { findHandoffEdgeId } from "@/lib/canvas/observability";

const nodeTypes = { agent: AgentNode };

type SessionWorkspaceProps = {
  sessionId: string;
  sessionName: string;
};

function toFlowNodes(nodes: AgentGraphNode[]): Node[] {
  return nodes.map((node) => ({
    id: node.id,
    type: "agent",
    position: node.position,
    data: node.data,
  }));
}

function toFlowEdges(edges: HandoffGraphEdge[]): Edge[] {
  return edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: "smoothstep",
    animated: false,
    label: "Handoff",
    data: { contextFilter: edge.contextFilter },
  }));
}

function fromFlowState(
  nodes: Node[],
  edges: Edge[],
  entryAgentId: string | null,
): SessionGraph {
  const graph: SessionGraph = {
    nodes: nodes.map((node) => ({
      id: node.id,
      type: "agent",
      position: node.position,
      data: node.data as AgentGraphNode["data"],
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: "handoff",
      contextFilter: (edge.data as { contextFilter?: HandoffGraphEdge["contextFilter"] })
        ?.contextFilter,
    })),
  };

  return applyEntryAgentMarker(graph, entryAgentId);
}

export function SessionWorkspace({
  sessionId,
  sessionName,
}: SessionWorkspaceProps) {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [entryAgentId, setEntryAgentId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [loading, setLoading] = useState(true);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [animatingEdgeIds, setAnimatingEdgeIds] = useState<string[]>([]);
  const [tokenCounts, setTokenCounts] = useState<Record<string, number>>({});
  const [replayAgentId, setReplayAgentId] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedEdge = useMemo(
    () => edges.find((edge) => edge.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId],
  );

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const persistGraph = useCallback(
    async (
      nextNodes: Node[],
      nextEdges: Edge[],
      nextEntryAgentId: string | null,
    ) => {
      setSaveState("saving");
      try {
        const graph = fromFlowState(nextNodes, nextEdges, nextEntryAgentId);
        const response = await saveSessionGraph(
          sessionId,
          graph,
          nextEntryAgentId,
        );
        setEntryAgentId(response.entryAgentId);
        setNodes(toFlowNodes(response.graph.nodes));
        setEdges(toFlowEdges(response.graph.edges));
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [sessionId],
  );

  const scheduleSave = useCallback(
    (nextNodes: Node[], nextEdges: Edge[], nextEntryAgentId: string | null) => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }

      saveTimer.current = setTimeout(() => {
        void persistGraph(nextNodes, nextEdges, nextEntryAgentId);
      }, 500);
    },
    [persistGraph],
  );

  useEffect(() => {
    async function load() {
      try {
        const response = await fetchSessionGraph(sessionId);
        setEntryAgentId(response.entryAgentId);
        setNodes(toFlowNodes(response.graph.nodes));
        setEdges(toFlowEdges(response.graph.edges));
      } finally {
        setLoading(false);
      }
    }

    void load();

    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, [sessionId]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((current) => {
        const nextNodes = applyNodeChanges(changes, current);
        scheduleSave(nextNodes, edges, entryAgentId);
        return nextNodes;
      });
    },
    [edges, entryAgentId, scheduleSave],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setEdges((current) => {
        const nextEdges = applyEdgeChanges(changes, current);
        scheduleSave(nodes, nextEdges, entryAgentId);
        return nextEdges;
      });
    },
    [nodes, entryAgentId, scheduleSave],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((current) => {
        const nextEdges = addEdge(
          {
            ...connection,
            id: `edge-${connection.source}-${connection.target}`,
            type: "smoothstep",
            label: "Handoff",
          },
          current,
        );
        scheduleSave(nodes, nextEdges, entryAgentId);
        return nextEdges;
      });
    },
    [nodes, entryAgentId, scheduleSave],
  );

  function handleAddAgent() {
    const agentNode = createAgentNode({
      x: 120 + nodes.length * 40,
      y: 120 + nodes.length * 40,
    });
    const nextNodes = [...nodes, toFlowNodes([agentNode])[0]];
    setNodes(nextNodes);
    scheduleSave(nextNodes, edges, entryAgentId);
  }

  function handleNodeClick(_event: React.MouseEvent, node: Node) {
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
  }

  function handleEdgeClick(_event: React.MouseEvent, edge: Edge) {
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
  }

  function handleEdgeChange(updatedEdge: HandoffGraphEdge) {
    const nextEdges = edges.map((edge) =>
      edge.id === updatedEdge.id
        ? {
            ...edge,
            data: { contextFilter: updatedEdge.contextFilter },
          }
        : edge,
    );
    setEdges(nextEdges);
    scheduleSave(nodes, nextEdges, entryAgentId);
  }

  function handleAgentChange(updatedNode: AgentGraphNode) {
    const nextNodes = nodes.map((node) =>
      node.id === updatedNode.id
        ? {
            ...node,
            data: updatedNode.data,
          }
        : node,
    );
    setNodes(nextNodes);
    scheduleSave(nextNodes, edges, entryAgentId);
  }

  function handleSetEntryAgent() {
    if (!selectedNodeId) {
      return;
    }

    const nextEntryAgentId = selectedNodeId;
    setEntryAgentId(nextEntryAgentId);
    const nextNodes = nodes.map((node) => ({
      ...node,
      data: {
        ...(node.data as AgentGraphNode["data"]),
        isEntryAgent: node.id === nextEntryAgentId,
      },
    }));
    setNodes(nextNodes);
    scheduleSave(nextNodes, edges, nextEntryAgentId);
  }

  const agentLabels = useMemo(
    () =>
      Object.fromEntries(
        nodes.map((node) => [
          node.id,
          (node.data as AgentGraphNode["data"]).label,
        ]),
      ),
    [nodes],
  );

  const displayNodes = useMemo(
    () =>
      nodes.map((node) => ({
        ...node,
        data: {
          ...(node.data as AgentGraphNode["data"]),
          runtime: {
            isActive: node.id === activeAgentId,
            isReplayActive: node.id === replayAgentId,
            tokenCount: tokenCounts[node.id],
          },
        },
      })),
    [nodes, activeAgentId, replayAgentId, tokenCounts],
  );

  const displayEdges = useMemo(
    () =>
      edges.map((edge) => ({
        ...edge,
        animated: animatingEdgeIds.includes(edge.id),
        style: animatingEdgeIds.includes(edge.id)
          ? { stroke: "#0284c7", strokeWidth: 2 }
          : undefined,
      })),
    [edges, animatingEdgeIds],
  );

  function handleCanvasMetadata(metadata: CanvasStreamMetadata) {
    if (metadata.type === "active_agent" && metadata.activeAgentId) {
      setActiveAgentId(metadata.activeAgentId);
      setReplayAgentId(null);
    }

    if (metadata.type === "handoff" && metadata.handoff) {
      const edgeId =
        metadata.handoff.edgeId ??
        findHandoffEdgeId(
          edges.map((edge) => ({
            id: edge.id,
            source: edge.source,
            target: edge.target,
          })),
          metadata.handoff,
        );

      if (edgeId) {
        setAnimatingEdgeIds([edgeId]);
        if (animationTimer.current) {
          clearTimeout(animationTimer.current);
        }
        animationTimer.current = setTimeout(() => {
          setAnimatingEdgeIds([]);
        }, 1500);
      }

      setActiveAgentId(metadata.handoff.toAgentId);
    }

    if (metadata.type === "run_complete") {
      if (metadata.activeAgentId) {
        setActiveAgentId(metadata.activeAgentId);
      }
      if (metadata.tokenCounts) {
        setTokenCounts(metadata.tokenCounts);
      }
    }
  }

  function handleTraceLoaded(
    events: Array<{ type: string; payload: Record<string, unknown> }>,
  ) {
    const handoffs = events.filter((event) => event.type === "handoff");
    if (handoffs.length > 0) {
      const last = handoffs[handoffs.length - 1];
      setActiveAgentId(String(last?.payload.toAgentId ?? ""));
    }
  }

  function handleReplayStep(metadata: CanvasStreamMetadata) {
    if (metadata.type === "handoff" && metadata.handoff) {
      setReplayAgentId(metadata.handoff.toAgentId);
      handleCanvasMetadata(metadata);
      return;
    }

    if (metadata.type === "active_agent" && metadata.activeAgentId) {
      setReplayAgentId(metadata.activeAgentId);
      setActiveAgentId(metadata.activeAgentId);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">
        Loading canvas...
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
            Session workspace
          </p>
          <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            {sessionName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-500">
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
                ? "Saved"
                : saveState === "error"
                  ? "Save failed"
                  : "Auto-save on"}
          </span>
          <button
            type="button"
            onClick={handleAddAgent}
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Add Agent
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="min-h-0 flex-1">
          <ReactFlow
            nodes={displayNodes}
            edges={displayEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            nodeTypes={nodeTypes}
            fitView
            className="bg-zinc-50 dark:bg-zinc-950"
          >
            <Background />
            <MiniMap />
            <Controls />
          </ReactFlow>
        </div>

        {selectedEdge ? (
          <EdgeContextFilterPanel
            edge={{
              id: selectedEdge.id,
              source: selectedEdge.source,
              target: selectedEdge.target,
              type: "handoff",
              contextFilter: (
                selectedEdge.data as { contextFilter?: HandoffGraphEdge["contextFilter"] }
              )?.contextFilter,
            }}
            sourceLabel={
              agentLabels[selectedEdge.source] ?? selectedEdge.source
            }
            targetLabel={
              agentLabels[selectedEdge.target] ?? selectedEdge.target
            }
            onChange={handleEdgeChange}
            onClose={() => setSelectedEdgeId(null)}
          />
        ) : selectedNode ? (
          <AgentSettingsPanel
            node={{
              id: selectedNode.id,
              type: "agent",
              position: selectedNode.position,
              data: selectedNode.data as AgentGraphNode["data"],
            }}
            onChange={handleAgentChange}
            onSetEntryAgent={handleSetEntryAgent}
            onClose={() => setSelectedNodeId(null)}
          />
        ) : null}
      </div>

      <ConversationPanel
        sessionId={sessionId}
        agentLabels={agentLabels}
        onCanvasMetadata={handleCanvasMetadata}
        onTraceLoaded={handleTraceLoaded}
        onReplayStep={handleReplayStep}
      />
    </div>
  );
}
