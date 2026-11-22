import React, { useState, useEffect } from 'react';
import { 
  GitBranch, ArrowRight, Eye, Calendar, Layout, 
  Settings, Layers, Star, Plus, RefreshCw, Trash2, 
  Bookmark, CheckSquare, Square, Trophy, CheckCircle2 
} from 'lucide-react';
import HomeSkeleton from './home/HomeSkeleton';

interface BranchNode {
  id: string;
  title: string;
  isCompleted: boolean;
  positionX: number;
  positionY: number;
  shortDescription?: string;
  substeps?: Array<{ id: string; text: string; completed: boolean }>;
}

interface Branch {
  id: string;
  title: string;
  color: string;
  icon: string;
  nodes: BranchNode[];
}

interface EdgeData {
  id: string;
  sourceId: string;
  targetId: string;
  type?: string;
  label?: string;
}

const DEFAULT_BRANCHES: Branch[] = [
  {
    id: 'web-dev',
    title: 'Web Architecture',
    color: '#3b82f6',
    icon: 'Code2',
    nodes: [
      { 
        id: 'web-1', 
        title: 'HTML & Semantic DOM', 
        isCompleted: true, 
        positionX: 100, 
        positionY: 150,
        shortDescription: 'Master tags layout, standard schema, and DOM nodes validation.'
      },
      { 
        id: 'web-2', 
        title: 'CSS Grid & Flexbox Layouts', 
        isCompleted: true, 
        positionX: 380, 
        positionY: 150,
        shortDescription: 'Compile fluid containers and precise geometric placements.'
      },
      { 
        id: 'web-3', 
        title: 'Next.js 14 App Router', 
        isCompleted: false, 
        positionX: 660, 
        positionY: 150,
        shortDescription: 'Understand server-components, suspended route streaming, and API endpoints.'
      }
    ]
  },
  {
    id: 'ai-ml',
    title: 'AI & Machine Learning',
    color: '#a855f7',
    icon: 'Brain',
    nodes: [
      { 
        id: 'ai-1', 
        title: 'Linear Algebra & Gradients', 
        isCompleted: true, 
        positionX: 100, 
        positionY: 340,
        shortDescription: 'Compute high-dimensional spatial metrics and cost transforms.'
      },
      { 
        id: 'ai-2', 
        title: 'Transformers & Encoders', 
        isCompleted: false, 
        positionX: 380, 
        positionY: 340,
        shortDescription: 'Structure multi-head self-attention indexes and weights.'
      },
      { 
        id: 'ai-3', 
        title: 'LLM Fine-Tuning Labs', 
        isCompleted: false, 
        positionX: 660, 
        positionY: 340,
        shortDescription: 'Manage LoRA parameters and customize weight variables.'
      }
    ]
  },
  {
    id: 'career-path',
    title: 'Global Career Path',
    color: '#10b981',
    icon: 'Briefcase',
    nodes: [
      { 
        id: 'car-1', 
        title: 'System Design Portfolio', 
        isCompleted: false, 
        positionX: 240, 
        positionY: 530,
        shortDescription: 'Build persistent system charts, message logs, and caching caches.'
      },
      { 
        id: 'car-2', 
        title: 'Technical Pitch Complete', 
        isCompleted: false, 
        positionX: 520, 
        positionY: 530,
        shortDescription: 'Simulate collaborative whiteboards and present star blueprints.'
      }
    ]
  }
];

const DEFAULT_EDGES: EdgeData[] = [
  { id: 'e-1-2', sourceId: 'web-1', targetId: 'web-2', type: 'smoothstep' },
  { id: 'e-2-3', sourceId: 'web-2', targetId: 'web-3', type: 'smoothstep' },
  { id: 'e-4-5', sourceId: 'ai-1', targetId: 'ai-2', type: 'smoothstep' },
  { id: 'e-5-6', sourceId: 'ai-2', targetId: 'ai-3', type: 'smoothstep' },
  { id: 'e-2-car1', sourceId: 'web-2', targetId: 'car-1', type: 'smoothstep' },
  { id: 'e-5-car2', sourceId: 'ai-2', targetId: 'car-2', type: 'smoothstep' }
];

interface HomePageProps {
  onNavigateToGraph: () => void;
}

export default function HomePage({ onNavigateToGraph }: HomePageProps) {
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [edges, setEdges] = useState<EdgeData[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [firstNode, setFirstNode] = useState('');
  const [newColor, setNewColor] = useState('#3b82f6');

  useEffect(() => {
    const timer = setTimeout(() => {
      const savedBranches = localStorage.getItem('onetree-branches');
      const savedEdges = localStorage.getItem('onetree-edges');

      if (savedBranches && savedEdges) {
        setBranches(JSON.parse(savedBranches));
        setEdges(JSON.parse(savedEdges));
      } else {
        setBranches(DEFAULT_BRANCHES);
        setEdges(DEFAULT_EDGES);
      }
      setLoading(false);
    }, 700);

    return () => clearTimeout(timer);
  }, []);

  const saveState = (updatedBranches: Branch[], updatedEdges: EdgeData[]) => {
    setBranches(updatedBranches);
    setEdges(updatedEdges);
    localStorage.setItem('onetree-branches', JSON.stringify(updatedBranches));
    localStorage.setItem('onetree-edges', JSON.stringify(updatedEdges));
  };

  const handleToggleNodeDirect = (branchId: string, nodeId: string) => {
    const updated = branches.map((b) => {
      if (b.id === branchId) {
        const updatedNodes = b.nodes.map((n) => {
          if (n.id === nodeId) {
            return { ...n, isCompleted: !n.isCompleted };
          }
          return n;
        });
        return { ...b, nodes: updatedNodes };
      }
      return b;
    });
    saveState(updated, edges);
  };

  const handleAddNewBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !firstNode.trim()) return;

    const newBranchId = `branch-${Date.now()}`;
    const newNodeId = `node-${Date.now()}`;
    const posY = 150 + branches.length * 180;

    const newBranch: Branch = {
      id: newBranchId,
      title: newTitle.trim(),
      color: newColor,
      icon: 'Bookmark',
      nodes: [
        {
          id: newNodeId,
          title: firstNode.trim(),
          isCompleted: false,
          positionX: 100,
          positionY: posY,
          shortDescription: 'First milestone step of your custom pathway branch.'
        }
      ]
    };

    const updatedBranches = [...branches, newBranch];
    const updatedEdges = [...edges];

    if (branches.length > 0) {
      const parentNode = branches[branches.length - 1].nodes[0];
      if (parentNode) {
        updatedEdges.push({
          id: `edge-${Date.now()}`,
          sourceId: parentNode.id,
          targetId: newNodeId,
          type: 'smoothstep'
        });
      }
    }

    saveState(updatedBranches, updatedEdges);
    setNewTitle('');
    setFirstNode('');
    setIsAddOpen(false);
  };

  const clearAllData = () => {
    saveState([], []);
  };

  const restoreDefaultData = () => {
    saveState(DEFAULT_BRANCHES, DEFAULT_EDGES);
  };

  if (loading) {
    return <HomeSkeleton />;
  }

  // Calculate metrics
  const totalNodes = branches.reduce((sum, b) => sum + b.nodes.length, 0);
  const completedNodes = branches.reduce((sum, b) => sum + b.nodes.filter(n => n.isCompleted).length, 0);
  const completionRate = totalNodes > 0 ? Math.round((completedNodes / totalNodes) * 100) : 0;

  const ACCENT_COLORS = [
    { hex: '#3b82f6', name: 'Blue' },
    { hex: '#a855f7', name: 'Purple' },
    { hex: '#10b981', name: 'Emerald' },
    { hex: '#f59e0b', name: 'Amber' },
    { hex: '#ec4899', name: 'Pink' }
  ];

  return (
    <div className="w-full min-h-[calc(100vh-80px)] bg-canvas-bg text-canvas-text flex flex-col font-sans transition-colors duration-250 relative">
      
      {/* Light grid background layers */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border-color)_1px,transparent_1px),linear-gradient(to_bottom,var(--border-color)_1px,transparent_1px)] bg-[size:5rem_5rem] pointer-events-none opacity-20" />
      
      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8 relative z-10">
        
        {/* Minimal Dashboard Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-canvas-border pb-6 gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-canvas-secondary px-2 py-0.5 text-[8px] font-mono font-bold tracking-widest text-canvas-muted uppercase border border-canvas-border mb-3">
              <span className="flex h-1 w-1 bg-emerald-500 rounded-full animate-ping" />
              <span>OVERVIEW SYSTEM ACTIVE</span>
            </div>
            <h1 className="font-sans text-2xl font-black tracking-tight text-canvas-text uppercase">
              OneTree Hub
            </h1>
            <p className="font-sans text-xs text-canvas-muted mt-1 leading-relaxed max-w-xl">
              Understand progress pipelines. Toggle key milestone achievements directly from the widgets, or expand any branch into the full-featured canvas editor.
            </p>
          </div>

          <div className="flex items-center space-x-3 self-start md:self-center">
            <button
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-canvas-inverse-bg text-canvas-inverse-text hover:opacity-90 font-mono text-[9px] font-bold uppercase tracking-widest transition-all active:scale-95 shadow-sm border border-canvas-border cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Branch</span>
            </button>
            <button
              onClick={onNavigateToGraph}
              className="inline-flex items-center space-x-2 px-4 py-2 border border-purple-500/30 text-purple-200 bg-purple-950/80 hover:bg-purple-900 hover:border-purple-400 font-mono text-[9px] font-bold uppercase tracking-widest transition-all active:scale-95 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Edit Graph</span>
            </button>
          </div>
        </div>

        {/* Aggregate Stats Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-canvas-card border border-canvas-border p-5">
            <span className="font-mono text-[9px] uppercase tracking-widest text-canvas-muted font-bold">Total Branches</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black">{branches.length}</span>
              <span className="font-mono text-[9px] text-canvas-dim uppercase">Active lanes</span>
            </div>
          </div>
          <div className="bg-canvas-card border border-canvas-border p-5">
            <span className="font-mono text-[9px] uppercase tracking-widest text-canvas-muted font-bold">Milestones</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black">{completedNodes} <span className="text-canvas-dim font-normal text-lg">/ {totalNodes}</span></span>
              <span className="font-mono text-[9px] text-canvas-muted font-bold uppercase">Complete</span>
            </div>
          </div>
          <div className="bg-canvas-card border border-canvas-border p-5">
            <span className="font-mono text-[9px] uppercase tracking-widest text-canvas-muted font-bold">Progress Rate</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black">{completionRate}%</span>
              <div className="flex-1 max-w-[80px] h-1.5 bg-canvas-secondary border border-canvas-border relative overflow-hidden self-center">
                <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${completionRate}%` }} />
              </div>
            </div>
          </div>
          <div className="bg-canvas-card border border-canvas-border p-5 flex flex-col justify-between">
            <span className="font-mono text-[9px] uppercase tracking-widest text-canvas-muted font-bold">Session State</span>
            <div className="flex items-center justify-between mt-2">
              <button 
                onClick={restoreDefaultData}
                width="auto"
                className="font-mono text-[9px] font-bold text-indigo-500 hover:underline hover:text-indigo-400 text-left transition-colors cursor-pointer"
              >
                Reset Templates
              </button>
              <button 
                onClick={clearAllData}
                className="font-mono text-[9px] font-bold text-rose-500 hover:underline hover:text-rose-400 text-right transition-colors cursor-pointer"
              >
                Wipe State
              </button>
            </div>
          </div>
        </div>

        {/* 
          Horizontal Scrollable Viewing Window Container
          User can swipe, mousewheel-scroll horizontally, or click through them.
        */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-canvas-text flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-canvas-muted" />
              <span>Skill Branch Pathways</span>
            </h2>
            <span className="font-mono text-[8px] text-canvas-dim uppercase tracking-wider">
              Shift/Scroll horizontally or Swipe to view
            </span>
          </div>

          {branches.length === 0 ? (
            <div className="border border-dashed border-canvas-border bg-canvas-card/50 py-20 px-4 text-center">
              <Bookmark className="w-8 h-8 text-canvas-dim mx-auto mb-3" />
              <p className="font-sans text-xs text-canvas-muted">No paths declared. Add a custom branch to initialize your learning graph.</p>
              <button
                onClick={() => setIsAddOpen(true)}
                className="mt-4 inline-flex items-center space-x-1 px-3 py-1.5 bg-canvas-inverse-bg text-canvas-inverse-text text-[9px] font-mono font-bold tracking-widest uppercase hover:opacity-90 transition-all cursor-pointer"
              >
                Create Branch
              </button>
            </div>
          ) : (
            /* 
              THE HORIZONTAL VIEWING WINDOW:
              A clean overflow-x-auto viewport with horizontal scrollbars.
              Limits bounds visually with custom padding and scroll snappings.
            */
            <div className="w-full overflow-x-auto py-2 flex gap-6 scrollbar-thin snap-x snap-mandatory">
              {branches.map((b) => {
                const completedCount = b.nodes.filter(n => n.isCompleted).length;
                const totalCount = b.nodes.length;
                const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

                return (
                  <div 
                    key={b.id}
                    className="flex-shrink-0 w-[290px] sm:w-[320px] bg-canvas-card border border-canvas-border hover:border-canvas-border-strong rounded-none shadow-sm flex flex-col justify-between transition-all duration-300 snap-start select-none group relative overflow-hidden"
                    style={{
                      borderTop: `3px solid ${b.color}`
                    }}
                  >
                    {/* Glowing Accent Indicator on Hover */}
                    <div className="absolute top-0 right-0 w-20 h-20 opacity-5 group-hover:opacity-10 transition-opacity bg-radial" style={{ backgroundColor: b.color, clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }} />

                    {/* Card Head */}
                    <div className="p-5 border-b border-canvas-border bg-canvas-secondary/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-2.5 h-2.5 rounded-none rotate-45" style={{ backgroundColor: b.color }} />
                          <h3 className="font-sans text-sm font-extrabold text-canvas-text tracking-tight group-hover:underline">
                            {b.title}
                          </h3>
                        </div>
                        <button
                          onClick={onNavigateToGraph}
                          title="Open in Canvas Editor"
                          className="text-canvas-dim hover:text-canvas-text transition-colors p-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Micro Progress Tracker */}
                      <div className="mt-4">
                        <div className="flex items-center justify-between font-mono text-[8px] text-canvas-muted uppercase tracking-wider mb-1.5">
                          <span>Milestones: {completedCount} / {totalCount}</span>
                          <span>{percent}%</span>
                        </div>
                        <div className="w-full h-1 bg-canvas-secondary overflow-hidden">
                          <div className="h-full transition-all duration-500" style={{ width: `${percent}%`, backgroundColor: b.color }} />
                        </div>
                      </div>
                    </div>

                    {/* Card List of nodes */}
                    <div className="p-5 flex-1 flex flex-col justify-between bg-canvas-card">
                      <div className="space-y-3">
                        <span className="block font-mono text-[8px] text-canvas-dim uppercase tracking-widest font-extrabold mb-1">Interactive Steps</span>
                        <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                          {b.nodes.map((n) => (
                            <div 
                              key={n.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleNodeDirect(b.id, n.id);
                              }}
                              className="flex items-center justify-between p-2 bg-canvas-secondary/50 border border-canvas-border hover:border-canvas-border-strong transition-colors cursor-pointer text-left"
                            >
                              <div className="flex items-center space-x-2.5 max-w-[85%]">
                                <button className="focus:outline-none transition-transform active:scale-90 flex-shrink-0">
                                  {n.isCompleted ? (
                                    <div 
                                      className="w-3 h-3 flex items-center justify-center text-black"
                                      style={{ backgroundColor: b.color }}
                                    >
                                      <CheckCircle2 className="w-2.5 h-2.5 stroke-[3px]" />
                                    </div>
                                  ) : (
                                    <div className="w-3 h-3 border border-canvas-border bg-canvas-bg" />
                                  )}
                                </button>
                                <span className={`font-sans text-[11px] truncate leading-none ${n.isCompleted ? 'text-canvas-muted line-through' : 'text-canvas-text font-medium'}`}>
                                  {n.title}
                                </span>
                              </div>
                              <span className="font-mono text-[7px] text-canvas-dim uppercase">
                                {n.isCompleted ? 'OK' : 'PEND'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Card Foot CTA */}
                      <button
                        onClick={onNavigateToGraph}
                        className="mt-5 w-full py-2 border border-canvas-border group-hover:border-canvas-text-muted bg-canvas-secondary/30 text-[9px] font-mono font-bold tracking-widest uppercase transition-all duration-200 hover:bg-canvas-secondary hover:text-canvas-text text-center flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Open Editor Panel</span>
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Informative Bento Zone Below */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 border-t border-canvas-border pt-8">
          <div className="bg-canvas-secondary/20 p-5 border border-canvas-border flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-none border border-canvas-border bg-canvas-card flex items-center justify-center mb-4">
                <Trophy className="w-4 h-4 text-yellow-500" />
              </div>
              <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-canvas-text">Dynamic Progress</h4>
              <p className="mt-2 font-sans text-xs text-canvas-muted leading-relaxed">
                Check off nodes inside cards directly to sync progress dynamically. The roadmap nodes communicate seamlessly with downstream dependency nodes.
              </p>
            </div>
            <span className="block font-mono text-[8px] text-canvas-muted mt-5 uppercase">Graphos Sync V1</span>
          </div>

          <div className="bg-canvas-secondary/20 p-5 border border-canvas-border flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-none border border-canvas-border bg-canvas-card flex items-center justify-center mb-4">
                <Layout className="w-4 h-4 text-indigo-500" />
              </div>
              <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-canvas-text">Interactive Canvas</h4>
              <p className="mt-2 font-sans text-xs text-canvas-muted leading-relaxed">
                Clicking the branch cards or utilizing the edit buttons automatically launches the SVG/HTML5 interactive viewport rendering connections, customized milestones, and substeps.
              </p>
            </div>
            <button 
              onClick={onNavigateToGraph}
              className="mt-5 self-start font-mono text-[9px] font-bold text-indigo-500 hover:underline hover:text-indigo-400 font-bold uppercase cursor-pointer"
            >
              Open Interactive Canvas →
            </button>
          </div>

          <div className="bg-canvas-secondary/20 p-5 border border-canvas-border flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-none border border-canvas-border bg-canvas-card flex items-center justify-center mb-4">
                <Settings className="w-4 h-4 text-emerald-500" />
              </div>
              <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-canvas-text">Personal Customizer</h4>
              <p className="mt-2 font-sans text-xs text-canvas-muted leading-relaxed">
                We're planning to introduce smart reminders, customizable milestones, and markdown synchronization modules and storage integrations in the near future.
              </p>
            </div>
            <span className="block font-mono text-[8px] text-canvas-dim mt-5 uppercase">Status: Staged</span>
          </div>
        </div>

      </div>

      {/* Modern Minimalistic Modal Branch Form */}
      {isAddOpen && (
        <div className="absolute inset-0 bg-canvas-bg/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-canvas-card border border-canvas-border-strong w-full max-w-sm overflow-hidden p-6 relative shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-sans text-xs font-bold uppercase tracking-widest text-canvas-text">
                Add Learning Branch
              </h3>
              <button 
                onClick={() => setIsAddOpen(false)}
                className="text-canvas-dim hover:text-canvas-text transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddNewBranch} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-mono text-[8px] uppercase font-bold text-canvas-muted tracking-wider">
                  Branch Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Infrastructure"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-canvas-secondary border border-canvas-border px-3 py-2 text-xs text-canvas-text placeholder-canvas-dim focus:outline-none focus:border-canvas-border-strong transition-colors font-sans"
                  maxLength={40}
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-[8px] uppercase font-bold text-canvas-muted tracking-wider">
                  First Milestone Step
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Design Interface Contract"
                  value={firstNode}
                  onChange={(e) => setFirstNode(e.target.value)}
                  className="w-full bg-canvas-secondary border border-canvas-border px-3 py-2 text-xs text-canvas-text placeholder-canvas-dim focus:outline-none focus:border-canvas-border-strong transition-colors font-sans"
                  maxLength={40}
                />
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-[8px] uppercase font-bold text-canvas-muted tracking-wider">
                  Accent Color
                </label>
                <div className="flex items-center space-x-2 pt-1">
                  {ACCENT_COLORS.map((color) => {
                    const isSelected = newColor === color.hex;
                    return (
                      <button
                        type="button"
                        key={color.hex}
                        onClick={() => setNewColor(color.hex)}
                        title={color.name}
                        className={`w-5 h-5 rounded-full transition-all relative cursor-pointer ${
                          isSelected ? 'scale-110 ring-1 ring-canvas-text ring-offset-2 ring-offset-canvas-card' : 'opacity-60 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-4 border-t border-canvas-border">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="text-[9px] font-mono uppercase tracking-widest text-canvas-muted hover:text-canvas-text transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-canvas-inverse-bg text-canvas-inverse-text text-[9px] font-mono font-bold tracking-widest uppercase transition-all hover:opacity-90 cursor-pointer"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
