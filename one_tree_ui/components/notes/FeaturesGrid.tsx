import { 
  GitMerge, FileText, Zap, Compass, Sparkles 
} from 'lucide-react';

export default function FeaturesGrid() {
  const highlights = [
    {
      icon: <GitMerge className="h-5 w-5 text-canvas-text" />,
      title: 'Interconnected Branches',
      description: 'Define multi-layered growth tracks. Paths can intertwine, ensuring prerequisites in mathematical fundamentals automatically pave the way for AI training.',
      badge: 'Architecture'
    },
    {
      icon: <FileText className="h-5 w-5 text-canvas-text" />,
      title: 'Decoupled Node Workspaces',
      description: 'Every single step acts as a full-fledged canvas with mutable markdown workspaces, task lists, and research links so you remain super focused.',
      badge: 'Focused UI'
    },
    {
      icon: <Zap className="h-5 w-5 text-canvas-text" />,
      title: 'Visual Progression Engine',
      description: 'When steps are completed, connected elements instantly update. Relationship trackers recalculate next-step directions dynamically.',
      badge: 'Core Logic'
    },
    {
      icon: <Compass className="h-5 w-5 text-canvas-text" />,
      title: 'Intellectual Context Storage',
      description: 'Branch repositories collect notes, documentation depths and knowledge summaries, serving as personalized context anchors for future AI assistance.',
      badge: 'AI Seed'
    }
  ];

  return (
    <section className="border-t border-canvas-border bg-canvas-secondary/30 relative transition-colors duration-250">
      
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        
        {/* Header Title context */}
        <div className="max-w-3xl">
          <h2 className="font-mono text-[10px] font-bold tracking-widest text-canvas-dim uppercase">
            A Growth Operating System
          </h2>
          <h3 className="mt-2 font-sans text-3xl font-extrabold tracking-tight text-canvas-text sm:text-4xl transition-colors duration-250">
            Designed for non-linear, <span className="font-serif italic font-normal text-canvas-text">high-agency</span> builders.
          </h3>
          <p className="mt-4 font-sans text-sm text-canvas-muted max-w-2xl leading-relaxed transition-colors duration-250">
            Folders and boards fail when skills are connected. We map your growth as it exists in reality: a beautiful, highly-related web of capabilities, prerequisite guides, and portfolio milestones.
          </p>
        </div>

        {/* Bento styled layout */}
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item, idx) => (
            <div 
              key={idx} 
              className="group relative rounded-none border border-canvas-border bg-canvas-card p-6 transition-all duration-300 hover:border-canvas-text shadow-sm"
            >
              
              <div className="flex items-center justify-between">
                <div className="inline-flex rounded-sm bg-canvas-secondary p-2.5 border border-canvas-border">
                  {item.icon}
                </div>
                <span className="font-mono text-[8.5px] tracking-widest font-bold uppercase text-canvas-muted border border-canvas-border bg-canvas-secondary px-2 py-0.5">
                  {item.badge}
                </span>
              </div>

              <h4 className="mt-5 font-sans text-sm font-bold tracking-tight text-canvas-text transition-colors duration-250">
                {item.title}
              </h4>
              <p className="mt-3 font-sans text-xs text-canvas-muted leading-relaxed transition-colors duration-250">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        {/* Progression visual roadmap banner */}
        <div className="mt-12 border border-canvas-border bg-canvas-secondary p-8 flex flex-col md:flex-row items-center justify-between gap-6 transition-colors duration-250">
          <div className="max-w-xl">
            <span className="inline-flex items-center space-x-1.5 bg-canvas-border px-2 py-0.5 font-mono text-[9px] font-bold text-canvas-muted uppercase">
              <Sparkles className="h-2.5 w-2.5" />
              <span>Expansion Modules</span>
            </span>
            <h4 className="mt-3 font-sans text-base font-bold text-canvas-text transition-colors duration-250">
              Planning to scale across any domain or skill tree.
            </h4>
            <p className="mt-1.5 font-sans text-xs text-canvas-muted leading-relaxed transition-colors duration-250">
              While initialized for React Developers, AI/ML Engineers, and Internship Prep, the fundamental Graph model accommodates fitness stacks, public speaking programs, enterprise architectures, and beyond.
            </p>
          </div>
          <div className="flex-shrink-0 flex items-center space-x-2 bg-canvas-card p-2.5 border border-canvas-border">
            <span className="font-mono text-[9px] text-canvas-dim font-bold uppercase tracking-wider px-1">Active Paths:</span>
            <div className="flex gap-1.5">
              <span className="bg-canvas-secondary px-2 py-1 font-mono text-[9px] font-bold text-canvas-text uppercase">WebDev</span>
              <span className="bg-canvas-secondary px-2 py-1 font-mono text-[9px] font-bold text-canvas-text uppercase">AI/ML</span>
              <span className="bg-canvas-secondary px-2 py-1 font-mono text-[9px] font-bold text-canvas-text uppercase">DSA Core</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

