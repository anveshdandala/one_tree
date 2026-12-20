import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Code, Brain, Briefcase, CheckCircle2, Circle, ArrowRight, 
  BookOpen, Sparkles, Check, Link, FileText, Plus, Layers, 
  Play, Compass, HelpCircle, Activity, ChevronRight, X, Edit2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Branch, StepNode, RelationshipEdge, UserObjective } from '../types';
import { INITIAL_BRANCHES, INITIAL_NODES, INITIAL_EDGES, MOCK_OBJECTIVES } from '../data';

// Custom icons based on Branch ID
const getBranchIcon = (id: string, className: string) => {
  switch (id) {
    case 'web-dev':
      return <Code className={className} />;
    case 'ai-ml':
      return <Brain className={className} />;
    default:
      return <Briefcase className={className} />;
  }
};

export default function VisualGraphDemo() {
  const [nodes, setNodes] = useState<StepNode[]>(INITIAL_NODES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('web-react');
  const [activeObjectiveId, setActiveObjectiveId] = useState<string | null>(null);
  const [activeBranchId, setActiveBranchId] = useState<string | null>('all');
  const [customNodeText, setCustomNodeText] = useState<{ [key: string]: string }>({});
  
  // Custom user interactive variables
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [creatorMode, setCreatorMode] = useState(false);
  const [newNodeTitle, setNewNodeTitle] = useState('');
  const [newNodeBranch, setNewNodeBranch] = useState('web-dev');

  // Find currently selected node
  const selectedNode = useMemo(() => {
    return nodes.find(n => n.id === selectedNodeId) || null;
  }, [nodes, selectedNodeId]);

  // Find active objective
  const activeObjective = useMemo(() => {
    return MOCK_OBJECTIVES.find(o => o.id === activeObjectiveId) || null;
  }, [activeObjectiveId]);

  // Handle substep check toggles
  const handleToggleSubstep = (nodeId: string, substepId: string) => {
    setNodes(prev => prev.map(n => {
      if (n.id !== nodeId) return n;
      
      const updatedSubsteps = n.substeps.map(s => 
        s.id === substepId ? { ...s, completed: !s.completed } : s
      );
      
      // If all substeps are checked, auto-complete the parent node! (Nice Progression flow)
      const allCompleted = updatedSubsteps.every(s => s.completed);
      
      return {
        ...n,
        substeps: updatedSubsteps,
        completed: allCompleted ? true : n.completed
      };
    }));
  };

  // Toggle complete state of a parent node
  const handleToggleNodeComplete = (nodeId: string) => {
    setNodes(prev => prev.map(n => {
      if (n.id !== nodeId) return n;
      const willBeCompleted = !n.completed;
      
      // When completing, also mark all children substeps completed to stay logical
      const updatedSubsteps = n.substeps.map(s => ({ ...s, completed: willBeCompleted }));
      
      return {
        ...n,
        completed: willBeCompleted,
        substeps: updatedSubsteps
      };
    }));
  };

  // Create a new customized node right on the Canvas! (Shows MVP graph flexibility)
  const handleCreateNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeTitle.trim()) return;

    // Scatter x, y offset depending on branch
    let xOffset = 300;
    let yOffset = 350;

    if (newNodeBranch === 'web-dev') {
      xOffset = 180 + (Math.random() * 40 - 20);
      yOffset = 360 + (Math.random() * 80 - 40);
    } else if (newNodeBranch === 'ai-ml') {
      xOffset = 820 + (Math.random() * 40 - 20);
      yOffset = 360 + (Math.random() * 80 - 40);
    } else {
      xOffset = 500 + (Math.random() * 40 - 20);
      yOffset = 420 + (Math.random() * 80 - 40);
    }

    const newId = `custom-${Date.now()}`;
    const newNode: StepNode = {
      id: newId,
      branchId: newNodeBranch,
      title: newNodeTitle,
      shortDescription: 'Custom user defined node. Expand workspace to refine your learning tracks, notes and resources.',
      completed: false,
      notes: 'Custom objectives tracker configured successfully.',
      markdownContent: `# ${newNodeTitle}\n\nThis is your custom learning workspace.\n\n### Your Action Checklist\n* Write ideas here\n* Add linked articles`,
      resources: [],
      substeps: [
        { id: `${newId}-sub-1`, text: 'Explore primary documentation indices', completed: false }
      ],
      x: xOffset,
      y: yOffset
    };

    setNodes(prev => [...prev, newNode]);
    setSelectedNodeId(newId);
    setNewNodeTitle('');
    setCreatorMode(false);
  };

  // Auto-connect dynamic lines. We need coords to draw in SVG.
  // Map node lists to dictionary for prompt coordinate lookups
  const nodesLookup = useMemo(() => {
    const map: { [id: string]: StepNode } = {};
    nodes.forEach(n => { map[n.id] = n; });
    return map;
  }, [nodes]);

  // Calculate active glowing relationships
  const computedEdges = useMemo(() => {
    return INITIAL_EDGES.map(edge => {
      const source = nodesLookup[edge.from];
      const target = nodesLookup[edge.to];
      if (!source || !target) return null;

      // Determine glow state: does it connect a completed node or is it active in selection?
      const isCompleted = source.completed && target.completed;
      const isPartiallyActive = source.completed || target.completed;
      const isSelected = selectedNodeId === edge.from || selectedNodeId === edge.to;
      const isObjectivePath = activeObjective 
        ? activeObjective.requiredNodes.includes(edge.from) && activeObjective.requiredNodes.includes(edge.to)
        : false;

      return {
        ...edge,
        sourceX: source.x,
        sourceY: source.y,
        targetX: target.x,
        targetY: target.y,
        isCompleted,
        isPartiallyActive,
        isSelected,
        isObjectivePath
      };
    }).filter(Boolean);
  }, [nodesLookup, selectedNodeId, activeObjective]);

  return (
    <div id="interactive-demo" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Visual Heading Section */}
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center space-x-2 bg-canvas-secondary border border-canvas-border px-3 py-1 text-[10px] font-mono font-bold tracking-widest text-canvas-muted uppercase">
          <Activity className="h-3 w-3" />
          <span>02 // LIVE GRAPH PROTOTYPE</span>
        </div>
        <h2 className="mt-4 font-sans text-4xl font-extrabold tracking-tight text-canvas-text sm:text-5xl transition-colors duration-250">
          Visual Navigation & <span className="font-serif italic font-normal text-canvas-text">Directed Pathways</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl font-sans text-sm text-canvas-muted leading-relaxed transition-colors duration-250">
          The directed graph maps relationships and pre-requisites between branches. Select nodes to open customizable canvases, check off milestones, or test dynamic objective pathing.
        </p>
      </div>

      {/* Demo Controls Panel */}
      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
        
        {/* Branch Filters */}
        <div className="rounded-xl border border-canvas-border bg-canvas-secondary p-5 transition-colors duration-250">
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-widest text-canvas-dim">
            Active Domains Context
          </h3>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => { setActiveBranchId('all'); setActiveObjectiveId(null); }}
              className={`rounded-none px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                activeBranchId === 'all' && !activeObjectiveId
                  ? 'bg-canvas-inverse-bg text-canvas-inverse-text border border-canvas-inverse-bg'
                  : 'bg-canvas-card text-canvas-muted hover:text-canvas-text border border-canvas-border'
              } cursor-pointer`}
            >
              All Intersections
            </button>
            {INITIAL_BRANCHES.map(b => (
              <button
                key={b.id}
                onClick={() => { setActiveBranchId(b.id); setActiveObjectiveId(null); }}
                className={`flex items-center space-x-1.5 rounded-none px-3 py-1.5 font-sans text-xs font-bold uppercase tracking-tight transition-all ${
                  activeBranchId === b.id && !activeObjectiveId
                    ? 'bg-canvas-inverse-bg text-canvas-inverse-text border border-canvas-inverse-bg'
                    : 'bg-canvas-card text-canvas-muted hover:text-canvas-text border border-canvas-border'
                } cursor-pointer`}
              >
                {getBranchIcon(b.id, 'h-3.5 w-3.5')}
                <span>{b.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic AI Objective Guides */}
        <div className="rounded-xl border border-canvas-border bg-canvas-secondary p-5 transition-colors duration-250">
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-widest text-canvas-dim">
            Intelligent Objectives Pathing
          </h3>
          <div className="mt-4 flex flex-col space-y-2">
            {MOCK_OBJECTIVES.map(obj => {
              const numCompleted = obj.requiredNodes.filter(id => nodesLookup[id]?.completed).length;
              const ratio = numCompleted / obj.requiredNodes.length;
              const isSelected = activeObjectiveId === obj.id;

              return (
                <button
                  key={obj.id}
                  onClick={() => {
                    setActiveObjectiveId(isSelected ? null : obj.id);
                    setActiveBranchId(isSelected ? 'all' : obj.targetBranch);
                  }}
                  className={`flex flex-col text-left rounded-none p-2.5 border transition-all ${
                    isSelected
                      ? 'bg-canvas-inverse-bg border-canvas-inverse-bg text-canvas-inverse-text shadow-sm'
                      : 'bg-canvas-card border-canvas-border text-canvas-muted hover:text-canvas-text'
                  } cursor-pointer`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-sans text-xs font-bold uppercase tracking-tight">{obj.title}</span>
                    <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded-none ${isSelected ? 'bg-canvas-inverse-text/20 text-canvas-inverse-text' : 'bg-canvas-secondary text-canvas-text border border-canvas-border'}`}>
                      {Math.ceil(ratio * 100)}% Match
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Stats and Sandbox Node Insertion */}
        <div className="rounded-xl border border-canvas-border bg-canvas-secondary p-5 flex flex-col justify-between transition-colors duration-250">
          <div>
            <h3 className="font-mono text-[10px] font-bold uppercase tracking-widest text-canvas-dim">
              Interactive Dashboard Analytics
            </h3>
            <div className="mt-4 flex items-center justify-between border-b border-canvas-border pb-2.5">
              <span className="font-sans text-xs text-canvas-muted font-bold uppercase tracking-wide">Mastery Checklist:</span>
              <span className="font-mono text-xs font-bold text-canvas-text bg-canvas-card border border-canvas-border px-2 py-0.5 rounded-none">
                {nodes.filter(n => n.completed).length} / {nodes.length} Steps
              </span>
            </div>
          </div>

          <div className="mt-3">
            {!creatorMode ? (
              <button
                onClick={() => setCreatorMode(true)}
                className="flex items-center justify-center space-x-2 w-full border border-dashed border-canvas-border-strong bg-canvas-card hover:bg-canvas-inverse-bg py-2.5 px-3 font-mono text-[10px] font-bold uppercase tracking-widest text-canvas-text hover:text-canvas-inverse-text transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Inject Custom Node</span>
              </button>
            ) : (
              <form onSubmit={handleCreateNode} className="flex flex-col space-y-2">
                <input
                  type="text"
                  placeholder="e.g. Master Fast APIs"
                  value={newNodeTitle}
                  onChange={e => setNewNodeTitle(e.target.value)}
                  className="bg-canvas-card border border-canvas-border text-xs text-canvas-text placeholder-canvas-dim px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-canvas-text focus:border-canvas-text font-sans"
                  maxLength={30}
                  autoFocus
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={newNodeBranch}
                    onChange={e => setNewNodeBranch(e.target.value)}
                    className="bg-canvas-card border border-canvas-border text-[9px] text-canvas-text/80 px-1.5 py-1 focus:outline-none"
                  >
                    <option value="web-dev">Web Dev Branch</option>
                    <option value="ai-ml">AI/ML Branch</option>
                    <option value="internship-prep">Intern Prep</option>
                  </select>
                  <div className="flex space-x-1.5 font-sans">
                    <button
                      type="button"
                      onClick={() => setCreatorMode(false)}
                      className="text-[9px] font-mono text-canvas-muted hover:text-canvas-text uppercase tracking-wider font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-canvas-inverse-bg text-canvas-inverse-text font-mono text-[9px] font-bold uppercase tracking-wider px-2 py-1 hover:opacity-90 transition-all cursor-pointer"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Main Canvas Workspace Matrix split */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Graph Canvas Container (Column span 7-8 on large desktop) */}
        <div className="lg:col-span-8 bg-canvas-secondary/20 rounded-xl border border-canvas-border p-4 relative overflow-auto shadow-sm min-h-[580px] transition-colors duration-250">
          
          {/* Custom SVG grid indicators */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--canvas-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--canvas-border)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none opacity-40 transition-colors duration-250" />

          {/* Connected Branches Layout indicators */}
          <div className="absolute top-4 inset-x-4 flex justify-between pointer-events-none opacity-40 select-none">
            <span className="font-mono text-[10px] font-bold text-canvas-text uppercase tracking-wider">01 // Web Core</span>
            <span className="font-mono text-[10px] font-bold text-canvas-text uppercase tracking-wider">02 // Placements</span>
            <span className="font-mono text-[10px] font-bold text-canvas-text uppercase tracking-wider">03 // Intelligence</span>
          </div>

          {/* Vector Edges Layer */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ minWidth: 960, minHeight: 580 }}>
            {computedEdges.map((edge) => {
              if (!edge) return null;
              
              // Define dynamic bezier shape paths (gently curved transitions)
              const dx = edge.targetX - edge.sourceX;
              const controlX1 = edge.sourceX + dx * 0.4;
              const controlY1 = edge.sourceY;
              const controlX2 = edge.sourceX + dx * 0.6;
              const controlY2 = edge.targetY;
              
              const pathString = `M ${edge.sourceX} ${edge.sourceY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${edge.targetX} ${edge.targetY}`;
              
              // Edge styling depending on completion state or selection paths
              let strokeColor = 'var(--border-strong)';
              let strokeWidth = '1.2';
              let lineDash = 'none';

              if (activeObjective) {
                const srcInObj = activeObjective.requiredNodes.includes(edge.from);
                const targetInObj = activeObjective.requiredNodes.includes(edge.to);
                
                if (srcInObj && targetInObj) {
                  strokeColor = 'var(--text-main)';
                  strokeWidth = '2.2';
                } else {
                  strokeColor = 'var(--border-color)';
                }
              } else if (edge.isCompleted) {
                strokeColor = 'var(--text-main)';
                strokeWidth = '1.8';
              } else if (edge.isSelected) {
                strokeColor = 'var(--text-main)';
                strokeWidth = '2.4';
              } else if (edge.isPartiallyActive) {
                strokeColor = 'var(--border-strong)';
                strokeWidth = '1.2';
                lineDash = '3,3';
              }

              return (
                <g key={edge.id} className="transition-all duration-300">
                  {/* Primary visible pathway line */}
                  <path
                    d={pathString}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={lineDash}
                    className="transition-all duration-300"
                  />
                  {/* Visual moving node particle indicator */}
                  {(edge.isCompleted || edge.isSelected) && (
                    <circle r="3" fill="var(--text-main)">
                      <animateMotion dur="5s" repeatCount="indefinite" path={pathString} />
                    </circle>
                  )}
                  {/* Small conceptual visual edge labels if hovered */}
                  {edge.label && (edge.isSelected || hoveredNodeId === edge.from || hoveredNodeId === edge.to) && (
                    <foreignObject
                      x={(edge.sourceX + edge.targetX) / 2 - 80}
                      y={(edge.sourceY + edge.targetY) / 2 - 12}
                      width="160"
                      height="24"
                      className="overflow-visible pointer-events-none"
                    >
                      <div className="bg-canvas-card border border-canvas-border text-[9px] text-canvas-text font-mono py-0.5 px-1.5 shadow-sm text-center truncate scale-90 rounded">
                        {edge.label}
                      </div>
                    </foreignObject>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Nodes Layer Rendered inside flexible map box overlay */}
          <div className="relative min-w-[960px] min-h-[550px] pointer-events-none">
            {nodes.map((node) => {
              // Filters
              const isSelected = selectedNodeId === node.id;
              
              // Objective path highlights
              let isHighlightedByObjective = false;
              if (activeObjective) {
                isHighlightedByObjective = activeObjective.requiredNodes.includes(node.id);
              }

              // Determine minimalist borders/highlights
              let cardClass = 'bg-canvas-card border border-canvas-border hover:border-canvas-border-strong';
              if (isSelected) {
                cardClass = 'bg-canvas-card border-2 border-canvas-inverse-bg ring-1 ring-canvas-inverse-bg/10 shadow-md';
              } else if (isHighlightedByObjective) {
                cardClass = 'bg-canvas-card border border-canvas-text shadow-sm';
              }

              // Dim state if looking at objective and this node isn't in it
              const isDimmed = activeObjective && !isHighlightedByObjective;

              return (
                <div
                  key={node.id}
                  style={{ left: node.x, top: node.y }}
                  className="absolute pointer-events-auto transition-all duration-300"
                >
                  <div
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 flex items-center space-x-3 rounded-none p-3.5 transition-all select-none cursor-pointer w-64 ${cardClass} ${isDimmed ? 'opacity-20 filter blur-[0.5px]' : 'opacity-100'}`}
                  >
                    {/* Checkbox button allowing rapid toggling right on graph */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleNodeComplete(node.id);
                      }}
                      className="flex-shrink-0 text-canvas-muted hover:text-canvas-text transition-colors cursor-pointer"
                    >
                      {node.completed ? (
                        <div className="h-4 w-4 bg-canvas-inverse-bg flex items-center justify-center text-canvas-inverse-text">
                          <Check className="h-2.5 w-2.5" />
                        </div>
                      ) : (
                        <div className="h-4 w-4 border border-canvas-border-strong bg-transparent" />
                      )}
                    </button>

                    {/* Step description detail text */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-1 justify-between">
                        <span className="font-mono text-[8px] text-canvas-dim tracking-widest font-bold uppercase">
                          {node.branchId === 'web-dev' ? 'WEB_CORE' : node.branchId === 'ai-ml' ? 'ML_CORE' : 'CAREER'}
                        </span>
                        {node.completed && (
                          <span className="font-mono text-[8px] tracking-widest text-canvas-muted font-bold bg-canvas-secondary border border-canvas-border px-1 rounded uppercase">DONE</span>
                        )}
                      </div>
                      <h4 className="truncate font-sans text-xs font-bold text-canvas-text mt-0.5 group-hover:underline">
                        {node.title}
                      </h4>
                    </div>

                    {/* Miniature right helper arrow indicator */}
                    <span className="flex-shrink-0 text-canvas-dim group-hover:text-canvas-text transition-colors">
                      <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Quick interactive user tooltips */}
          <div className="absolute bottom-4 left-4 bg-canvas-card border border-canvas-border rounded p-2.5 font-mono text-[9px] text-canvas-muted max-w-xs pointer-events-none shadow-sm transition-colors duration-250">
            💡 <span className="text-canvas-text font-bold uppercase">Sandbox Guide:</span> Toggle status squares directly in the canvas cards to visual pre-requisites logic.
          </div>
        </div>

        {/* Node Detail Canvas Workspace Panel (Column span 4-5) */}
        <div className="lg:col-span-4 self-stretch flex flex-col h-full bg-canvas-card rounded-xl border border-canvas-border overflow-hidden shadow-sm transition-colors duration-250">
          <AnimatePresence mode="wait">
            {selectedNode ? (
              <motion.div
                key={selectedNode.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex flex-col h-full"
              >
                {/* Visual Workspace Header */}
                <div className="border-b border-canvas-border bg-canvas-secondary p-5 transition-colors duration-250">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[9px] font-bold text-canvas-muted uppercase tracking-widest">
                        Workspace Notes Box
                      </span>
                    </div>
                    {/* Status badge toggler */}
                    <button
                      onClick={() => handleToggleNodeComplete(selectedNode.id)}
                      className={`flex items-center space-x-1.5 text-[10px] uppercase font-mono font-bold tracking-wider px-2.5 py-1 rounded-none transition-all cursor-pointer ${
                        selectedNode.completed 
                          ? 'bg-canvas-inverse-bg text-canvas-inverse-text border border-canvas-inverse-bg' 
                          : 'bg-transparent text-canvas-muted border border-canvas-border hover:border-canvas-text hover:text-canvas-text'
                      }`}
                    >
                      <span>{selectedNode.completed ? 'Completed' : 'Active Track'}</span>
                    </button>
                  </div>
                  
                  <h3 className="mt-4 font-sans text-xl font-extrabold tracking-tight text-canvas-text transition-colors duration-250">
                    {selectedNode.title}
                  </h3>
                  <p className="mt-1.5 font-sans text-xs text-canvas-muted leading-relaxed transition-colors duration-250">
                    {selectedNode.shortDescription}
                  </p>
                </div>

                {/* Micro Tabs: Resources & Tasks lists */}
                <div className="flex-1 overflow-y-auto p-5 space-y-5" style={{ maxHeight: '420px' }}>
                  
                  {/* Task Substeps Tracker */}
                  <div>
                    <h4 className="font-mono text-[9px] font-bold tracking-widest text-canvas-dim uppercase mb-3 flex items-center justify-between">
                      <span>Progression Blueprint Substeps</span>
                      <span className="text-canvas-text bg-canvas-secondary border border-canvas-border px-1.5 py-0.5 rounded-none font-mono font-bold font-mono">
                        {selectedNode.substeps.filter(s => s.completed).length} / {selectedNode.substeps.length}
                      </span>
                    </h4>
                    <div className="rounded-none border border-canvas-border overflow-hidden divide-y divide-canvas-border bg-canvas-card">
                      {selectedNode.substeps.map(sub => (
                        <div
                          key={sub.id}
                          onClick={() => handleToggleSubstep(selectedNode.id, sub.id)}
                          className="flex items-start space-x-3 p-3 hover:bg-canvas-secondary/50 transition-colors cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={sub.completed}
                            onChange={() => {}} // Tap handler bound to parent container div
                            className="mt-0.5 rounded-none border-canvas-border bg-canvas-card text-canvas-text focus:ring-1 focus:ring-canvas-text h-3.5 w-3.5"
                          />
                          <span className={`font-sans text-xs transition-colors leading-relaxed ${
                            sub.completed ? 'text-canvas-muted line-through' : 'text-canvas-text font-bold'
                          }`}>
                            {sub.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Custom Markdown Canvas Mockup */}
                  <div>
                    <h4 className="font-mono text-[9px] font-bold tracking-widest text-canvas-dim uppercase mb-3">
                      Mutable Canvas Workspace (Markdown Format)
                    </h4>
                    <div className="rounded-none border border-canvas-border bg-canvas-secondary/30 p-3 h-44 overflow-y-auto font-sans text-xs text-canvas-text leading-relaxed custom-markdown">
                      <div className="prose prose-xs">
                        {/* Rendering simulated MD structure simply to avoid dependency overload on landing */}
                        <div className="text-canvas-muted bg-canvas-secondary border border-canvas-border p-2 rounded-none mb-2 font-mono text-[9px] flex justify-between items-center">
                          <span>📝 Editable Live Notebook Content</span>
                          <span className="text-canvas-dim font-mono text-[8px] tracking-wide uppercase font-bold">MARKDOWN MD</span>
                        </div>
                        {selectedNode.markdownContent.startsWith('#') ? (
                          <div className="space-y-2">
                            <textarea
                              value={customNodeText[selectedNode.id] ?? "### Custom Learning Log & Checkpoints\n\n- Mastered async arrays and parameter hooks\n- Linked references stored in memory indexes\n- Tested gradient maps."}
                              onChange={(e) => setCustomNodeText({ ...customNodeText, [selectedNode.id]: e.target.value })}
                              className="w-full h-28 bg-transparent border-0 resize-none outline-none font-mono text-[10px] text-canvas-text/80 focus:ring-0 placeholder-canvas-dim"
                            />
                          </div>
                        ) : (
                          <p className="font-mono text-[10px] text-canvas-text/80">{selectedNode.markdownContent}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Linked Learning Resources */}
                  {selectedNode.resources.length > 0 && (
                    <div>
                      <h4 className="font-mono text-[9px] font-bold tracking-widest text-canvas-dim uppercase mb-2.5">
                        Validated Resource Directory
                      </h4>
                      <div className="flex flex-col space-y-2">
                        {selectedNode.resources.map((res, i) => (
                          <a
                            key={i}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between rounded-none border border-canvas-border bg-canvas-secondary p-2.5 text-xs text-canvas-muted hover:bg-canvas-secondary/75 transition-all"
                          >
                            <span className="flex items-center space-x-2">
                              <BookOpen className="h-3.5 w-3.5 text-canvas-dim" />
                              <span className="font-sans font-bold text-canvas-text">{res.title}</span>
                            </span>
                            <span className="rounded-none bg-canvas-card border border-canvas-border px-1.5 py-0.5 font-mono text-[8px] text-canvas-dim">
                              {res.category}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                {/* Adaptive AI suggestions memory pane */}
                <div className="border-t border-canvas-border bg-canvas-secondary p-3.5 mt-auto flex items-center space-x-2.5 transition-colors duration-250">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="font-mono text-[9px] text-canvas-muted leading-normal">
                    AI Context Memory: <strong className="text-canvas-text font-bold uppercase tracking-wider">Semantic Sync Ready</strong> {'//'} Completing {selectedNode.branchId === 'web-dev' ? 'Web Core' : 'ML Maths'} unlocks subsequent internship readiness nodes.
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8 text-center h-full my-auto transition-colors duration-250">
                <Compass className="h-8 w-8 text-canvas-dim animate-spin" style={{ animationDuration: '8s' }} />
                <h3 className="mt-4 font-mono text-xs font-bold uppercase text-canvas-text">Select a Learning Node</h3>
                <p className="mt-2 font-sans text-xs text-canvas-muted max-w-[200px]">
                  Choose any node from the visual system network on the left to verify objectives detail.
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
