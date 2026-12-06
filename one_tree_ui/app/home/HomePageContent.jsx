"use client";

import { useState, useMemo, useCallback, useEffect, use } from "react";
import Link from "next/link";
import { Plus, X, ExternalLink, CheckCircle2, Circle } from "lucide-react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  MarkerType,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

const fieldDefinitions = [
  {
    key: "title",
    label: "Branch Name",
    placeholder: "e.g. Machine Learning",
    maxLength: 60,
  },
  {
    key: "description",
    label: "Description",
    placeholder: "e.g. Learning path for core ML concepts",
    maxLength: 120,
  },
  {
    key: "objective",
    label: "Objective",
    placeholder: "e.g. Build a real-time ML model",
    maxLength: 120,
  },
];

const ACCENT_COLORS = [
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#a855f7", // Purple
  "#f59e0b", // Amber
  "#f43f5e", // Rose
];

function BranchHeaderNode({ data }) {
  const { branch, onAddNode } = data;
  const color = branch.color || "#3b82f6";

  return (
    <div
      className="min-w-64 border-2 bg-canvas-card px-4 py-3 shadow-lg select-none text-left rounded-sm transition-shadow hover:shadow-xl"
      style={{ borderColor: color }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-zinc-500 !rounded-none"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-canvas-text truncate max-w-[170px]">
          {branch.title || "Untitled Branch"}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddNode?.(branch.id);
          }}
          className="flex h-6 w-6 items-center justify-center border border-canvas-border hover:border-canvas-text text-canvas-muted hover:text-canvas-text font-bold text-xs bg-canvas-secondary transition-all active:scale-95 cursor-pointer rounded"
          title="Add step checkpoint / sub-node to this branch"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-1.5 font-mono text-[9px] uppercase tracking-wider text-canvas-muted line-clamp-1">
        {branch.objective || branch.description || "Branch Headquarters"}
      </p>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-zinc-500 !rounded-none"
      />
    </div>
  );
}

function StepNode({ data }) {
  const { node, branch, onToggle, onClick } = data;
  const color = branch?.color || "#3b82f6";
  const isCompleted = !!node.isCompleted;

  return (
    <div
      onClick={() => onClick?.(node)}
      className="min-w-60 border border-canvas-border bg-canvas-card px-4 py-3 shadow-md hover:border-canvas-border-strong transition-all cursor-pointer select-none text-left rounded-sm"
      style={{ borderLeft: `4px solid ${color}` }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2 !h-2 !bg-zinc-500 !rounded-none"
      />
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 shrink-0 rotate-45"
          style={{ background: color }}
        />
        <span className="text-[11px] font-bold uppercase tracking-wide text-canvas-text flex-1 truncate">
          {node.title}
        </span>
      </div>
      {node.description && (
        <p className="mt-1.5 text-[10px] leading-relaxed text-canvas-muted line-clamp-2">
          {node.description}
        </p>
      )}
      <div
        className="mt-3 flex items-center justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onToggle?.(node.id)}
          className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity"
        >
          {isCompleted ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Circle className="h-3.5 w-3.5 text-canvas-muted" />
          )}
          <span className="font-mono text-[8.5px] uppercase tracking-wide text-canvas-muted font-bold">
            {isCompleted ? "Completed" : "Pending"}
          </span>
        </button>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2 !h-2 !bg-zinc-500 !rounded-none"
      />
    </div>
  );
}

const nodeTypes = {
  branchHeader: BranchHeaderNode,
  stepNode: StepNode,
};

function convertBranchesToFlow(branches = []) {
  const flowNodes = [];
  const flowEdges = [];

  const sourceBranches =
    Array.isArray(branches) && branches.length > 0
      ? branches
      : [
        {
          id: "starter-branch",
          title: "Core Pathway",
          description: "Click + on this card to create your first sub-node!",
          objective: "Starter Branch",
          color: "#3b82f6",
          nodes: [],
        },
      ];

  sourceBranches.forEach((branch, branchIndex) => {
    const branchX = branch.positionX || branchIndex * 380;
    const branchY = branch.positionY || 40;
    const branchNodes = [...(branch.nodes || [])];

    flowNodes.push({
      id: `branch-${branch.id}`,
      type: "branchHeader",
      position: { x: branchX, y: branchY },
      draggable: true,
      data: { branch },
    });

    branchNodes.forEach((node, nodeIndex) => {
      const nodeId = `node-${node.id}`;
      flowNodes.push({
        id: nodeId,
        type: "stepNode",
        position: {
          x: node.positionX || branchX,
          y: node.positionY || branchY + 110 + nodeIndex * 130,
        },
        draggable: true,
        data: { node, branch },
      });

      const prevId =
        nodeIndex === 0
          ? `branch-${branch.id}`
          : `node-${branchNodes[nodeIndex - 1].id}`;

      flowEdges.push({
        id: `e-${prevId}-${nodeId}`,
        source: prevId,
        target: nodeId,
        type: "smoothstep",
        animated: !!node.isCompleted,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: {
          stroke: node.isCompleted
            ? branch.color || "#3b82f6"
            : "rgba(255, 255, 255, 0.2)",
          strokeWidth: node.isCompleted ? 2 : 1.2,
        },
      });
    });
  });

  return { flowNodes, flowEdges };
}
  

export default function HomePageContent({ branches = [] }) {
  const [isAddBranchOpen, setIsAddBranchOpen] = useState(false);
  const [isSubmittingBranch, setIsSubmittingBranch] = useState(false);
  const [branchList, setBranchList] = useState(branches);
  const [formValues, setFormValues] = useState({
    title: "",
    description: "",
    objective: "",
    color: ACCENT_COLORS[0],
    icon: "",
  });
  const router = useRouter();
  const { user } = useUser();
  console.log('clerk sent user data', user);

  useEffect(() => {
    window.localStorage.setItem("onetree-branches", JSON.stringify(branchList));
  }, [branchList]);
//   function openNote(node) {
//   router.push(`/home/notes/${node.id}`);
// }

  // Sub-node creation state
  const [nodeDraft, setNodeDraft] = useState({
    branchId: null,
    title: "",
    description: "",
  });
  const [isCreatingNode, setIsCreatingNode] = useState(false);

  // Selected node inspection state
  const [selectedNode, setSelectedNode] = useState(null);

  const initialFlow = useMemo(
    () => convertBranchesToFlow(branchList),
    [branchList],
  );
  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node.data.node);
  }, []);

  const openNote = useCallback((node) => {
    router.push(`/home/notes/${node.id}`);
  }, [router]);

  useEffect(() => {
    if (selectedNode) {
      openNote(selectedNode);
    }
  }, [selectedNode, openNote]);

  const [nodes, setNodes] = useState(initialFlow.flowNodes);
  const [edges, setEdges] = useState(initialFlow.flowEdges);

  useEffect(() => {
    setNodes(initialFlow.flowNodes);
    setEdges(initialFlow.flowEdges);
  }, [initialFlow]);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  );

  const onNodeDragStop = useCallback(async (event, node) => {
    try {
      const updates = [{
        id: node.id,
        x: node.position.x,
        y: node.position.y,
        kind: node.type === "branchHeader" ? "branch" : "node"
      }];
      await fetch('/api/graph/positions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates })
      });
    } catch (err) {
      console.error("Failed to update node position:", err);
    }
  }, []);

  const onConnect = useCallback(
    (connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed },
          },
          eds,
        ),
      ),
    [],
  );

  const handleAddNodeTrigger = useCallback((branchId) => {
    setNodeDraft({ branchId, title: "", description: "" });
  }, []);

  const handleToggleNode = useCallback(
    async (nodeId) => {
      // Optimistic update
      setBranchList((prevBranches) =>
        prevBranches.map((b) => ({
          ...b,
          nodes: (b.nodes || []).map((n) =>
            n.id === nodeId ? { ...n, isCompleted: !n.isCompleted } : n,
          ),
        })),
      );

      try {
        await fetch(`/api/branches/nodes/${nodeId}/toggle`, {
          method: "PATCH",
        });
      } catch (err) {
        console.error("Failed to toggle node completion:", err);
      }
    },
    [],
  );

  const handleSelectNode = useCallback((node) => {
    setSelectedNode(node);
    openNote(node);
  }, []);

  const customFlowNodes = useMemo(
    () =>
      nodes.map((n) => {
        if (n.type === "branchHeader") {
          return {
            ...n,
            data: { ...n.data, onAddNode: handleAddNodeTrigger },
          };
        }
        if (n.type === "stepNode") {
          return {
            ...n,
            data: {
              ...n.data,
              onToggle: handleToggleNode,
              onClick: handleSelectNode,
            },
          };
        }
        return n;
      }),
    [nodes, handleAddNodeTrigger, handleToggleNode, handleSelectNode],
  );

  const branchCount = branchList.length;

  const updateField = (field) => (event) => {
    setFormValues((currentValues) => ({
      ...currentValues,
      [field]: event.target.value,
    }));
  };

  const openAddBranch = () => setIsAddBranchOpen(true);
  const closeAddBranch = () => setIsAddBranchOpen(false);

  const handleBranchSubmit = async (event) => {
    event.preventDefault();
    const title = formValues.title.trim();
    if (!title) return;

    setIsSubmittingBranch(true);

    try {
      const res = await fetch(`/api/branches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: formValues.description.trim(),
          objective: formValues.objective.trim(),
          color: formValues.color || ACCENT_COLORS[0],
        }),
      });

      if (!res.ok) throw new Error("Failed to create branch.");

      const createdBranch = await res.json();
      setBranchList((current) => [
        ...current,
        { ...createdBranch, nodes: [] },
      ]);
      setFormValues({
        title: "",
        description: "",
        objective: "",
        color: ACCENT_COLORS[0],
        icon: "",
      });
      setIsAddBranchOpen(false);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmittingBranch(false);
    }
  };

  const handleCreateSubNode = async (event) => {
    event.preventDefault();
    const title = nodeDraft.title.trim();
    if (!title || !nodeDraft.branchId) return;

    setIsCreatingNode(true);

    try {
      let branchId = nodeDraft.branchId;

      if (branchId === "starter-branch") {
        const branchRes = await fetch("/api/branches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "Core Pathway",
            description: "Your first learning pathway",
            objective: "Starter Branch",
            color: "#3b82f6",
          }),
        });

        if (!branchRes.ok) {
          const error = await branchRes.json().catch(() => null);
          throw new Error(error?.error || "Failed to create starter branch.");
        }

        const createdBranch = await branchRes.json();
        branchId = createdBranch.id;
      }

      const res = await fetch(`/api/branches/${branchId}/nodes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: nodeDraft.description.trim(),
        }),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(error?.error || "Failed to create sub-node.");
      }

      const newNode = await res.json();

      // Append new node to that branch in branchList
      setBranchList((prevBranches) =>
        prevBranches.map((b) => {
          if (b.id === branchId || b.id === "starter-branch") {
            return {
              ...(b.id === "starter-branch"
                ? { id: branchId, title: b.title, description: b.description, objective: b.objective, color: b.color }
                : b),
              nodes: [...(b.nodes || []), newNode],
            };
          }
          return b;
        }),
      );

      setNodeDraft({ branchId: null, title: "", description: "" });
    } catch (error) {
      console.error("Failed to create sub-node:", error);
    } finally {
      setIsCreatingNode(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-64px)] w-full flex-col bg-canvas-bg font-sans text-canvas-text transition-colors duration-200">
      {/* Top Header */}
      <div className="relative z-10 border-b border-canvas-border bg-canvas-secondary/90 px-6 py-3.5 backdrop-blur-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-2.5 w-2.5 rotate-45 rounded-none bg-canvas-text" />
            <div>
              <h1 className="text-sm font-extrabold uppercase tracking-tight text-canvas-text">
                OneTree Home
              </h1>
              <p className="mt-0.5 block font-mono text-[8px] uppercase tracking-wider text-canvas-muted">
                {branchCount} {branchCount === 1 ? "branch" : "branches"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/home/graph"
              className="inline-flex items-center gap-1.5 border border-canvas-border px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-canvas-muted hover:border-canvas-text hover:text-canvas-text transition-colors"
            >
              <span>Fullscreen Graph</span>
              <ExternalLink className="h-3 w-3" />
            </Link>

            <button
              type="button"
              onClick={openAddBranch}
              className="inline-flex items-center gap-2 border border-canvas-inverse-bg bg-canvas-inverse-bg px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-canvas-inverse-text transition-all hover:opacity-90 active:scale-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Branch</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Graph Canvas Area */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <section className="flex min-h-[calc(100vh-168px)] flex-1 flex-col border border-canvas-border bg-canvas-card shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-canvas-border px-4 py-3">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-canvas-text">
                Interactive Graph
              </h2>
              <span className="font-mono text-[9px] uppercase tracking-wider text-canvas-muted bg-canvas-secondary px-2 py-0.5 border border-canvas-border">
                Click &quot;+&quot; on any branch to create sub-nodes
              </span>
            </div>
            <span className="font-mono text-[9px] uppercase tracking-wider text-canvas-muted">
              {branchCount} branches
            </span>
          </div>

          <div className="flex flex-1 items-center justify-center bg-canvas-bg relative">
            <div className="w-full h-full min-h-[620px]">
              <ReactFlow
                nodes={customFlowNodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeDragStop={onNodeDragStop}
                onConnect={onConnect}
                nodesDraggable={true}
                nodesConnectable={true}
                elementsSelectable={true}
                fitView
                fitViewOptions={{ padding: 0.25 }}
                minZoom={0.2}
                maxZoom={2}
                className="w-full h-full"
                style={{ width: "100%", height: "100%", minHeight: "620px" }}
              >
                <Background
                  variant={BackgroundVariant.Lines}
                  color="var(--border-strong)"
                  gap={32}
                  size={1}
                />
                <Controls
                  showInteractive={false}
                  className="!bg-canvas-card !border !border-canvas-border !shadow-md [&_button]:!bg-canvas-card [&_button]:!border-b [&_button]:!border-canvas-border [&_button]:!text-canvas-muted hover:[&_button]:!text-canvas-text [&_svg]:!fill-current"
                />
                <MiniMap
                  position="bottom-right"
                  nodeColor={(n) => n.data?.branch?.color || "#3b82f6"}
                  maskColor="rgba(0, 0, 0, 0.45)"
                  className="!bg-canvas-card !border !border-canvas-border"
                  style={{ width: 120, height: 90 }}
                />
              </ReactFlow>
            </div>
          </div>
        </section>
      </div>

      {/* Add Branch Modal */}
      {isAddBranchOpen ? (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-canvas-bg/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg border border-canvas-border-strong bg-canvas-card p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-canvas-border pb-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-canvas-text">
                  Add Branch
                </h3>
                <p className="mt-1 text-xs text-canvas-muted">
                  Create a new learning branch. You can attach sub-nodes immediately after.
                </p>
              </div>
              <button
                type="button"
                onClick={closeAddBranch}
                className="text-canvas-dim transition-colors hover:text-canvas-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleBranchSubmit} className="mt-5 space-y-4">
              {fieldDefinitions.map((field) => (
                <label key={field.key} className="block space-y-1">
                  <span className="block font-mono text-[8px] font-bold uppercase tracking-wider text-canvas-muted">
                    {field.label}
                  </span>
                  <input
                    type="text"
                    required={field.key === "title"}
                    placeholder={field.placeholder}
                    value={formValues[field.key]}
                    onChange={updateField(field.key)}
                    maxLength={field.maxLength}
                    className="w-full border border-canvas-border bg-canvas-secondary px-3 py-2 text-xs text-canvas-text placeholder-canvas-dim focus:border-canvas-border-strong focus:outline-none"
                    autoFocus={field.key === "title"}
                  />
                </label>
              ))}

              <div className="space-y-1">
                <span className="block font-mono text-[8px] font-bold uppercase tracking-wider text-canvas-muted">
                  Accent Color
                </span>
                <div className="flex items-center gap-2 pt-1">
                  {ACCENT_COLORS.map((hex) => (
                    <button
                      type="button"
                      key={hex}
                      onClick={() => setFormValues((v) => ({ ...v, color: hex }))}
                      className={`h-6 w-6 transition-all cursor-pointer ${formValues.color === hex
                        ? "scale-110 border-2 border-canvas-text shadow"
                        : "opacity-60 hover:opacity-100"
                        }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-canvas-border pt-4">
                <button
                  type="button"
                  onClick={closeAddBranch}
                  className="text-[9px] font-mono uppercase tracking-widest text-canvas-muted transition-colors hover:text-canvas-text cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBranch}
                  className="inline-flex items-center gap-2 bg-canvas-inverse-bg px-4 py-2 text-[9px] font-bold uppercase tracking-widest text-canvas-inverse-text transition-all hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isSubmittingBranch ? "Saving" : "Create Branch"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Add Sub-Node Modal */}
      {nodeDraft.branchId ? (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-canvas-bg/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-md border border-canvas-border-strong bg-canvas-card p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-canvas-border pb-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-canvas-text">
                  Add Sub-Node Checkpoint
                </h3>
                <p className="mt-1 text-xs text-canvas-muted">
                  Add a learning step or checkpoint connected to this branch.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNodeDraft({ branchId: null, title: "", description: "" })}
                className="text-canvas-dim transition-colors hover:text-canvas-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubNode} className="mt-5 space-y-4">
              <label className="block space-y-1">
                <span className="block font-mono text-[8px] font-bold uppercase tracking-wider text-canvas-muted">
                  Step Title
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master Backpropagation"
                  value={nodeDraft.title}
                  onChange={(e) =>
                    setNodeDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  maxLength={70}
                  className="w-full border border-canvas-border bg-canvas-secondary px-3 py-2 text-xs text-canvas-text placeholder-canvas-dim focus:border-canvas-border-strong focus:outline-none"
                  autoFocus
                />
              </label>

              <label className="block space-y-1">
                <span className="block font-mono text-[8px] font-bold uppercase tracking-wider text-canvas-muted">
                  Description / Goal
                </span>
                <textarea
                  placeholder="e.g. Learn how gradient descent adjusts weights across layers."
                  value={nodeDraft.description}
                  onChange={(e) =>
                    setNodeDraft((d) => ({ ...d, description: e.target.value }))
                  }
                  rows={3}
                  className="w-full border border-canvas-border bg-canvas-secondary px-3 py-2 text-xs text-canvas-text placeholder-canvas-dim focus:border-canvas-border-strong focus:outline-none resize-none"
                />
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-canvas-border pt-4">
                <button
                  type="button"
                  onClick={() => setNodeDraft({ branchId: null, title: "", description: "" })}
                  className="text-[9px] font-mono uppercase tracking-widest text-canvas-muted transition-colors hover:text-canvas-text cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingNode || !nodeDraft.title.trim()}
                  className="inline-flex items-center gap-2 bg-canvas-inverse-bg px-4 py-2 text-[9px] font-bold uppercase tracking-widest text-canvas-inverse-text transition-all hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isCreatingNode ? "Adding..." : "Add Sub-Node"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Selected Node Details Drawer */}
      {selectedNode ? (
        <div className="fixed bottom-6 right-6 z-40 w-80 border border-canvas-border-strong bg-canvas-card p-5 shadow-2xl animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-mono text-[8px] uppercase tracking-wider text-canvas-muted font-bold">
                Step Node Selected
              </span>
              <h4 className="mt-1 text-xs font-bold uppercase tracking-wider text-canvas-text">
                {selectedNode.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              className="text-canvas-dim hover:text-canvas-text cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {selectedNode.description && (
            <p className="mt-3 text-[11px] leading-relaxed text-canvas-muted">
              {selectedNode.description}
            </p>
          )}
          <div className="mt-4 flex items-center justify-between border-t border-canvas-border pt-3">
            <span className="font-mono text-[9px] uppercase tracking-wider text-canvas-muted">
              Status:{" "}
              <strong className={selectedNode.isCompleted ? "text-emerald-500" : "text-amber-500"}>
                {selectedNode.isCompleted ? "Completed" : "Pending"}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                handleToggleNode(selectedNode.id);
                setSelectedNode((n) => ({ ...n, isCompleted: !n.isCompleted }));
              }}
              className="px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider border border-canvas-border hover:border-canvas-text text-canvas-text cursor-pointer"
            >
              Toggle
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
