import React, { useState, useEffect } from 'react';
import { Bookmark, CheckCircle2, ChevronLeft, Calendar, Layout, Info } from 'lucide-react';
import HomeGraph from './graph/HomeGraph';
import EmptyState from './home/EmptyState';
import HomeSkeleton from './home/HomeSkeleton';

interface BranchNode {
  id: string;
  title: string;
  isCompleted: boolean;
  positionX: number;
  positionY: number;
  shortDescription?: string;
  substeps?: Array<{ id: string; text: string; completed: boolean }>;
  notes?: string;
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
        shortDescription: 'Master tags layout, standard schema, and DOM nodes validation.',
        substeps: [
          { id: 'ws-1', text: 'Structure semantic tags', completed: true },
          { id: 'ws-2', text: 'Audit accessibility attributes', completed: true },
        ],
        notes: 'Strictly follow screen reader validation criteria.'
      },
      { 
        id: 'web-2', 
        title: 'CSS Grid & Flexbox Layouts', 
        isCompleted: true, 
        positionX: 380, 
        positionY: 150,
        shortDescription: 'Compile fluid containers and precise geometric placements.',
        substeps: [
          { id: 'ws-3', text: 'Build grid layouts', completed: true },
          { id: 'ws-4', text: 'Check aspect-ratio parameters', completed: true },
        ],
        notes: 'Responsive layout breakpoints validation.'
      },
      { 
        id: 'web-3', 
        title: 'Next.js 14 App Router', 
        isCompleted: false, 
        positionX: 660, 
        positionY: 150,
        shortDescription: 'Understand server-components, suspended route streaming, and API endpoints.',
        substeps: [
          { id: 'ws-5', text: 'Declare metadata parameters', completed: false },
          { id: 'ws-6', text: 'Simulate stream transitions', completed: false },
        ],
        notes: 'Integrate loading and error boundaries.'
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
        shortDescription: 'Compute high-dimensional spatial metrics and cost transforms.',
        substeps: [
          { id: 'as-1', text: 'Trace partial derivatives manually', completed: true },
          { id: 'as-2', text: 'Plot loss minimize grids', completed: true },
        ],
        notes: 'Matrix cross-products verification is essential.'
      },
      { 
        id: 'ai-2', 
        title: 'Transformers & Encoders', 
        isCompleted: false, 
        positionX: 380, 
        positionY: 340,
        shortDescription: 'Structure multi-head self-attention indexes and weights.',
        substeps: [
          { id: 'as-3', text: 'Query, Key, Value mappings', completed: false },
          { id: 'as-4', text: 'Embed position coefficients', completed: false },
        ],
        notes: 'Self-attention scales with high dimensional arrays.'
      },
      { 
        id: 'ai-3', 
        title: 'LLM Fine-Tuning Labs', 
        isCompleted: false, 
        positionX: 660, 
        positionY: 340,
        shortDescription: 'Manage LoRA parameters and customize weight variables.',
        substeps: [
          { id: 'as-5', text: 'Tweak learning rate decay', completed: false },
          { id: 'as-6', text: 'Sanitize dataset adapters', completed: false },
        ],
        notes: 'Optimize GPU allocations to avoid out-of-memory errors.'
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
        shortDescription: 'Build persistent system charts, message logs, and caching caches.',
        substeps: [
          { id: 'cs-1', text: 'Define DB synchronization loops', completed: false },
          { id: 'cs-2', text: 'Draw horizontal database clusters', completed: false },
        ],
        notes: 'Verify Redis connection structures.'
      },
      { 
        id: 'car-2', 
        title: 'Technical Pitch Complete', 
        isCompleted: false, 
        positionX: 520, 
        positionY: 530,
        shortDescription: 'Simulate collaborative whiteboards and present star blueprints.',
        substeps: [
          { id: 'cs-3', text: 'Refine system diagram pitches', completed: false },
          { id: 'cs-4', text: 'Practice real-time query feedback', completed: false },
        ],
        notes: 'Summarize challenges clearly and objectively.'
      }
    ]
  }
];

const DEFAULT_EDGES: EdgeData[] = [
  { id: 'e-1-2', sourceId: 'web-1', targetId: 'web-2', type: 'smoothstep', label: 'Layout Core' },
  { id: 'e-2-3', sourceId: 'web-2', targetId: 'web-3', type: 'smoothstep', label: 'Automation integration' },
  { id: 'e-4-5', sourceId: 'ai-1', targetId: 'ai-2', type: 'smoothstep', label: 'Models base' },
  { id: 'e-5-6', sourceId: 'ai-2', targetId: 'ai-3', type: 'smoothstep', label: 'Tuning pipeline' },
  { id: 'e-2-car1', sourceId: 'web-2', targetId: 'car-1', type: 'smoothstep', label: 'Portfolio application' },
  { id: 'e-5-car2', sourceId: 'ai-2', targetId: 'car-2', type: 'smoothstep', label: 'Career integration' }
];

interface GraphPageProps {
  onBackToHome?: () => void;
}

export default function GraphPage({ onBackToHome }: GraphPageProps) {
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [edges, setEdges] = useState<EdgeData[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [soloGraphView, setSoloGraphView] = useState(false);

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
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  const saveState = (updatedBranches: Branch[], updatedEdges: EdgeData[]) => {
    setBranches(updatedBranches);
    setEdges(updatedEdges);
    localStorage.setItem('onetree-branches', JSON.stringify(updatedBranches));
    localStorage.setItem('onetree-edges', JSON.stringify(updatedEdges));
  };

  const handleToggleNode = (nodeId: string) => {
    const updated = branches.map((b) => {
      const updatedNodes = b.nodes.map((n) => {
        if (n.id === nodeId) {
          const toggledState = !n.isCompleted;
          return {
            ...n,
            isCompleted: toggledState,
            substeps: n.substeps?.map(sub => ({ ...sub, completed: toggledState }))
          };
        }
        return n;
      });
      return { ...b, nodes: updatedNodes };
    });
    saveState(updated, edges);
  };

  const handleToggleSubstep = (nodeId: string, substepId: string) => {
    const updated = branches.map((b) => {
      const updatedNodes = b.nodes.map((n) => {
        if (n.id === nodeId && n.substeps) {
          const updatedSubsteps = n.substeps.map(sub => {
            if (sub.id === substepId) {
              return { ...sub, completed: !sub.completed };
            }
            return sub;
          });
          
          const allDone = updatedSubsteps.every(s => s.completed);

          return {
            ...n,
            substeps: updatedSubsteps,
            isCompleted: allDone
          };
        }
        return n;
      });
      return { ...b, nodes: updatedNodes };
    });
    saveState(updated, edges);
  };

  const handleAddBranch = (branchData: { title: string; color: string; firstNodeTitle: string }) => {
    const newBranchId = `branch-${Date.now()}`;
    const newNodeId = `node-${Date.now()}`;
    
    const bCount = branches.length;
    const posY = 150 + bCount * 180;

    const newBranch: Branch = {
      id: newBranchId,
      title: branchData.title,
      color: branchData.color,
      icon: 'Bookmark',
      nodes: [
        {
          id: newNodeId,
          title: branchData.firstNodeTitle,
          isCompleted: false,
          positionX: 100,
          positionY: posY,
          shortDescription: 'First checkpoint node of the newly created learning pathway branch.',
          substeps: [
            { id: `${newNodeId}-sub1`, text: 'Explore primary resources and documents', completed: false },
            { id: `${newNodeId}-sub2`, text: 'Build modular prototype setups', completed: false },
          ]
        }
      ]
    };

    const updatedBranches = [...branches, newBranch];
    
    const updatedEdges = [...edges];
    if (branches.length > 0) {
      const precedingLastNode = branches[branches.length - 1].nodes[0];
      if (precedingLastNode) {
        updatedEdges.push({
          id: `edge-auto-${Date.now()}`,
          sourceId: precedingLastNode.id,
          targetId: newNodeId,
          type: 'smoothstep',
          label: 'Progression Route'
        });
      }
    }

    saveState(updatedBranches, updatedEdges);
  };

  const handleAddNodeToBranch = (branchId: string, nodeData: { title: string; description: string; content: string }) => {
    const newNodeId = `node-${Date.now()}`;
    const updated = branches.map((b) => {
      if (b.id === branchId) {
        const order = b.nodes.length;
        const newNode: BranchNode = {
          id: newNodeId,
          title: nodeData.title,
          isCompleted: false,
          positionX: 100,
          positionY: 150 + order * 100,
          shortDescription: nodeData.description,
          notes: nodeData.content,
          substeps: [
            { id: `${newNodeId}-sub1`, text: 'Explore primary resources and documents', completed: false }
          ]
        };
        return { ...b, nodes: [...b.nodes, newNode] };
      }
      return b;
    });

    const updatedEdges = [...edges];
    const targetBranch = branches.find(b => b.id === branchId);
    if (targetBranch && targetBranch.nodes.length > 0) {
      const prevNodeId = targetBranch.nodes[targetBranch.nodes.length - 1].id;
      updatedEdges.push({
        id: `e-${prevNodeId}-${newNodeId}-${Date.now()}`,
        sourceId: prevNodeId,
        targetId: newNodeId,
        type: 'smoothstep'
      });
    } else {
      updatedEdges.push({
        id: `e-branch-${branchId}-${newNodeId}-${Date.now()}`,
        sourceId: `branch-${branchId}`,
        targetId: newNodeId,
        type: 'smoothstep'
      });
    }

    saveState(updated, updatedEdges);
  };

  const handleConnectEdges = (sourceId: string, targetId: string) => {
    const sourceClean = sourceId.startsWith('node-') ? sourceId.replace('node-', '') : sourceId;
    const targetClean = targetId.startsWith('node-') ? targetId.replace('node-', '') : targetId;

    if (edges.some(e => e.sourceId === sourceClean && e.targetId === targetClean)) return;

    const newEdge: EdgeData = {
      id: `e-${sourceClean}-${targetClean}-${Date.now()}`,
      sourceId: sourceClean,
      targetId: targetClean,
      type: 'smoothstep'
    };
    saveState(branches, [...edges, newEdge]);
  };

  const handleNodesDragStop = (updates: Array<{ id: string; x: number; y: number }>) => {
    const updatedBranches = branches.map(b => {
      const updatedNodes = b.nodes.map(n => {
        const matchingId = `node-${n.id}`;
        const update = updates.find(u => u.id === matchingId || u.id === n.id);
        if (update) {
          return { ...n, positionX: update.x, positionY: update.y };
        }
        return n;
      });
      return { ...b, nodes: updatedNodes };
    });
    saveState(updatedBranches, edges);
  };

  const handleClearAll = () => {
    saveState([], []);
    setSelectedNodeId(null);
  };

  const handleRestoreDefaults = () => {
    saveState(DEFAULT_BRANCHES, DEFAULT_EDGES);
    setSelectedNodeId(null);
  };

  if (loading) {
    return <HomeSkeleton />;
  }

  const isEmpty = branches.length === 0;

  const selectedNode = branches
    .flatMap((b) => b.nodes.map((n) => ({ ...n, color: b.color, branchTitle: b.title })))
    .find((n) => n.id === selectedNodeId);

  return (
    <div className="w-full min-h-[calc(100vh-80px)] bg-canvas-bg text-canvas-text flex flex-col font-sans transition-colors duration-250">
      
      {/* Internal Navigation Subheader / Workspace Actions bar */}
      {!soloGraphView && (
        <div className="border-b border-canvas-border bg-canvas-secondary/80 backdrop-blur-sm px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 z-10">
          <div className="flex items-center space-x-3.5">
            {onBackToHome && (
              <button
                onClick={onBackToHome}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 border border-canvas-border hover:border-canvas-text bg-canvas-card font-mono text-[9px] font-bold uppercase tracking-widest text-canvas-text transition-all active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>
            )}
            <div className="hidden sm:block h-6 w-px bg-canvas-border" />
            <div>
              <h1 className="font-sans text-xs font-bold tracking-wider text-canvas-text uppercase">
                Interactive Canvas Workspace
              </h1>
              <p className="font-mono text-[8px] text-canvas-muted uppercase tracking-wider block mt-0.5">
                React Flow Engine // {branches.length} pathways Live
              </p>
            </div>
          </div>

          {/* Workspace Testing Sandbox helper triggers */}
          <div className="flex items-center space-x-4">
            {!isEmpty && (
              <button
                onClick={() => setSoloGraphView(true)}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 hover:from-purple-500/20 hover:to-indigo-500/20 border border-purple-500/30 text-purple-200 font-mono text-[9px] font-bold uppercase tracking-widest transition-all active:scale-95 cursor-pointer"
              >
                <span>Solo Graph Mode ▢</span>
              </button>
            )}

            {isEmpty ? (
              <button
                onClick={handleRestoreDefaults}
                className="text-canvas-muted hover:text-canvas-text font-mono text-[9px] font-bold uppercase tracking-wider underline cursor-pointer"
              >
                Restore Default Templates
              </button>
            ) : (
              <button
                onClick={handleClearAll}
                className="text-canvas-dim hover:text-rose-500 font-mono text-[9px] font-bold uppercase tracking-wider underline cursor-pointer hover:underline-offset-2 transition-all"
              >
                Wipe State
              </button>
            )}

            <div className="h-4 w-px bg-canvas-border" />

            <div className="flex items-center space-x-1.5 font-mono text-[8px] font-bold text-canvas-muted uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Verifiable Canvas Status</span>
            </div>
          </div>
        </div>
      )}

      <div 
        className="flex-1 w-full flex flex-col lg:flex-row relative" 
        style={{ 
          height: soloGraphView ? 'calc(100vh - 80px)' : 'calc(100vh - 140px)', 
          minHeight: '600px' 
        }}
      >
        
        {/* Core Canvas Arena */}
        <div 
          className="flex-1 relative overflow-hidden w-full" 
          style={{ 
            height: '100%',
            minHeight: '600px' 
          }}
        >
          {soloGraphView && (
            <div className="absolute top-4 left-4 z-50 flex items-center space-x-2">
              <button
                onClick={() => setSoloGraphView(false)}
                className="inline-flex items-center space-x-1.5 px-3 py-2 bg-canvas-inverse-bg text-canvas-inverse-text hover:opacity-90 font-mono text-[9px] font-bold uppercase tracking-widest transition-all active:scale-95 shadow-md border border-canvas-border cursor-pointer"
              >
                <span>Exit Solo Mode (Show Specs Drawer)</span>
              </button>
              <div className="bg-canvas-card/90 backdrop-blur-md px-3 py-2 border border-canvas-border text-[9px] font-mono text-canvas-text uppercase tracking-wider font-bold shadow-sm">
                Dedicated Full-Screen Graph View Active
              </div>
            </div>
          )}

          {isEmpty ? (
            <div className="absolute inset-0 bg-canvas-bg flex items-center justify-center">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border-color)_1px,transparent_1px),linear-gradient(to_bottom,var(--border-color)_1px,transparent_1px)] bg-[size:5rem_5rem] opacity-30 pointer-events-none" />
              <EmptyState onAddBranch={() => handleAddBranch({ title: 'Advisory Branch', color: '#10b981', firstNodeTitle: 'Analyze Project Structures' })} />
            </div>
          ) : (
            <HomeGraph 
              branches={branches}
              edges={edges}
              onToggleNode={handleToggleNode}
              onSelectNode={(id) => setSelectedNodeId(id)}
              onAddBranch={handleAddBranch}
              onAddNodeToBranch={handleAddNodeToBranch}
              onConnectEdges={handleConnectEdges}
              onNodesDragStop={handleNodesDragStop}
            />
          )}
        </div>

        {/* Selected Node Details Slide Drawer */}
        {selectedNode && !soloGraphView && (
          <div className="w-full lg:w-[350px] border-t lg:border-t-0 lg:border-l border-canvas-border bg-canvas-card flex flex-col h-auto lg:h-full z-20 transition-all duration-300">
            <div className="flex items-center justify-between px-5 py-4 border-b border-canvas-border bg-canvas-secondary">
              <div className="flex items-center space-x-2">
                <Bookmark className="w-3.5 h-3.5" style={{ color: selectedNode.color }} />
                <span className="font-mono text-[9px] uppercase tracking-widest text-canvas-muted font-bold">
                  Node Specifications
                </span>
              </div>
              <button
                onClick={() => setSelectedNodeId(null)}
                className="text-canvas-dim hover:text-canvas-text font-mono text-[10px] uppercase font-bold tracking-wider cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Scrollable node details information space */}
            <div className="p-5 flex-1 overflow-y-auto space-y-6">
              <div>
                <div 
                  className="inline-flex px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider font-bold mb-2 text-canvas-text border"
                  style={{ borderColor: selectedNode.color, backgroundColor: `${selectedNode.color}15` }}
                >
                  {selectedNode.branchTitle}
                </div>
                <h2 className="font-sans text-lg font-bold text-canvas-text tracking-tight leading-tight">
                  {selectedNode.title}
                </h2>
                <p className="mt-2 text-xs text-canvas-muted leading-relaxed">
                  {selectedNode.shortDescription || 'Understand standard parameter states, configure dynamic inputs, and coordinate output validations.'}
                </p>
              </div>

              {/* Functional Sub steps checkpoints */}
              {selectedNode.substeps && selectedNode.substeps.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-mono text-[8px] uppercase tracking-widest text-canvas-muted font-bold">
                    Substep Milestones
                  </h3>
                  <div className="space-y-2">
                    {selectedNode.substeps.map((sub) => (
                      <div 
                        key={sub.id}
                        onClick={() => handleToggleSubstep(selectedNode.id, sub.id)}
                        className="flex items-start space-x-3 p-2.5 bg-canvas-secondary border border-canvas-border hover:border-canvas-border-strong transition-colors cursor-pointer select-none"
                      >
                        <button className="focus:outline-none mt-0.5">
                          {sub.completed ? (
                            <div 
                              className="w-3.5 h-3.5 flex items-center justify-center text-black"
                              style={{ backgroundColor: selectedNode.color }}
                            >
                              <CheckCircle2 className="w-2.5 h-2.5 stroke-[3px]" />
                            </div>
                          ) : (
                            <div className="w-3.5 h-3.5 border border-canvas-border bg-canvas-bg" />
                          )}
                        </button>
                        <span className={`font-sans text-xs leading-tight transition-colors ${sub.completed ? 'text-canvas-muted line-through' : 'text-canvas-text font-medium'}`}>
                          {sub.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Context notes */}
              {selectedNode.notes && (
                <div className="p-4 bg-purple-500/5 border border-purple-500/10 text-xs">
                  <span className="font-mono text-[8px] uppercase text-purple-500 font-extrabold tracking-widest block mb-1">
                    🎯 ARCHITECTURAL TIP
                  </span>
                  <p className="text-canvas-text/80 dark:text-purple-200/80 font-sans leading-relaxed text-[10px]">
                    {selectedNode.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Memory and synchronization pane */}
            <div className="border-t border-canvas-border bg-canvas-secondary p-4 mt-auto">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="font-mono text-[8px] text-canvas-dim uppercase tracking-widest font-bold">
                  Synced dynamically to staging board
                </span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
