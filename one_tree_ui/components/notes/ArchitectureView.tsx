import { useState } from 'react';
import { 
  Cpu, Server, Layers, ArrowRight, CheckCircle2, 
  Sparkles, Network 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ArchitectureView() {
  const [activeTier, setActiveTier] = useState<'frontend' | 'backend' | 'ai'>('frontend');

  const architectureTiers = {
    frontend: {
      title: 'Interactive Client Layer',
      tech: 'Next.js, Tailwind CSS, React Flow',
      icon: <Layers className="h-4 w-4 text-canvas-text" />,
      color: 'text-canvas-text',
      borderColor: 'border-canvas-border',
      bgColor: 'bg-canvas-secondary',
      bullets: [
        'Draggable, scale-invariant branch networks mapped on high-performance Canvas structures',
        'State-driven dependency vectors automatically reacting to task progress checklists',
        'Staggered entry sequences and visual transitions managed via desktop-first layouts',
        'Responsive workspace configurations adapting instantly to custom markdown edit parameters'
      ],
      details: 'Renders fully reactive directed graphs, optimizing paint loops on coordinates when nodes are dragged.'
    },
    backend: {
      title: 'Main Services Layer',
      tech: 'Node.js, Express, PostgreSQL, Prisma ORM',
      icon: <Server className="h-4 w-4 text-canvas-text" />,
      color: 'text-canvas-text',
      borderColor: 'border-canvas-border',
      bgColor: 'bg-canvas-secondary',
      bullets: [
        'Fast REST APIs coordinating CRUD branches, steps, and complex edge mappings',
        'PostgreSQL schemas structured dynamically to trace directed acyclic graphs (DAGs)',
        'Secured JWT cookie handling protecting nodes and private note entries from scraping',
        'Asynchronous middleware hooks synchronizing user completions with recommendation scores'
      ],
      details: 'Manages user identities, graph definitions, notes storage, and triggers AI recommendation syncing.'
    },
    ai: {
      title: 'AI Intelligence Service',
      tech: 'Python, FastAPI, Vector Embeddings',
      icon: <Cpu className="h-4 w-4 text-canvas-text" />,
      color: 'text-canvas-text',
      borderColor: 'border-canvas-border',
      bgColor: 'bg-canvas-secondary',
      bullets: [
        'Generates automated progression sequences based on target placement requirements',
        'Embeds custom uploaded notes into localized vector memory spaces using LLM inference',
        'Computes relative progression scores across branches to flag prerequisite violations',
        'Identifies skill gaps and predicts potential career track horizons dynamically'
      ],
      details: 'Decoupled Python microservice parsing high-dimensional semantic vectors to generate customized roadmaps.'
    }
  };

  return (
    <section className="border-t border-canvas-border bg-canvas-bg py-20 px-4 sm:px-6 lg:px-8 transition-colors duration-250">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Visual Architecture Description text */}
          <div className="lg:col-span-5 animate-fade-in">
            <span className="inline-flex items-center space-x-1.5 bg-canvas-secondary border border-canvas-border py-1 px-3.5 font-mono text-[9px] text-canvas-text font-bold uppercase tracking-wider">
              <Network className="h-3.5 w-3.5 text-canvas-muted" />
              <span>Recommended Technical Architecture</span>
            </span>
            <h3 className="mt-4 font-sans text-3xl font-extrabold tracking-tight text-canvas-text sm:text-4xl transition-colors duration-250">
              Decoupled, high-performance <span className="font-serif italic font-normal text-canvas-text">structural flow.</span>
            </h3>
            <p className="mt-4 font-sans text-sm text-canvas-muted leading-relaxed transition-colors duration-250">
              We structure the system across three distinct logical pillars. Clicking the buttons highlights stack configurations, operational parameters, and computational boundaries.
            </p>

            {/* Selector Triggers */}
            <div className="mt-8 flex flex-col space-y-2.5">
              {(Object.keys(architectureTiers) as Array<keyof typeof architectureTiers>).map((tierKey) => {
                const tier = architectureTiers[tierKey];
                const isSelected = activeTier === tierKey;

                return (
                  <button
                    key={tierKey}
                    onClick={() => setActiveTier(tierKey)}
                    className={`flex items-center justify-between border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'bg-canvas-inverse-bg border-canvas-inverse-bg text-canvas-inverse-text shadow-sm'
                        : 'bg-canvas-card border-canvas-border text-canvas-muted hover:bg-canvas-secondary'
                    } cursor-pointer`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <div className={`p-1.5 rounded-sm ${isSelected ? 'bg-canvas-inverse-text/10' : 'bg-canvas-secondary'} border border-canvas-border`}>
                        {tier.icon}
                      </div>
                      <div>
                        <h4 className={`font-sans text-xs font-bold leading-tight uppercase tracking-wider ${isSelected ? 'text-canvas-inverse-text' : 'text-canvas-text'}`}>
                          {tierKey === 'frontend' ? 'Frontend client' : tierKey === 'backend' ? 'Main Backend' : 'AI Service'}
                        </h4>
                        <p className={`font-mono text-[9px] mt-0.5 ${isSelected ? 'text-canvas-inverse-text/70' : 'text-canvas-dim'}`}>{tier.tech}</p>
                      </div>
                    </div>
                    <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${isSelected ? 'translate-x-1 text-canvas-inverse-text' : 'text-canvas-dim'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Flow visualizer diagram */}
          <div className="lg:col-span-7 bg-canvas-card border border-canvas-border p-6 shadow-sm relative min-h-[420px] flex flex-col justify-between transition-colors duration-250">
            
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTier}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                {/* Header indicators */}
                <div className="flex items-center justify-between border-b border-canvas-border pb-4">
                  <div>
                    <span className="font-mono text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-none bg-canvas-secondary text-canvas-text border border-canvas-border">
                      {architectureTiers[activeTier].tech}
                    </span>
                    <h4 className="font-sans text-lg font-bold text-canvas-text mt-1.5">
                      {architectureTiers[activeTier].title}
                    </h4>
                  </div>
                  <Sparkles className="h-4 w-4 text-canvas-dim" />
                </div>

                {/* Bullets lists */}
                <div className="space-y-3">
                  {architectureTiers[activeTier].bullets.map((bullet, index) => (
                    <div key={index} className="flex items-start space-x-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-canvas-dim flex-shrink-0" />
                      <p className="font-sans text-xs text-canvas-muted leading-relaxed">
                        {bullet}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded bg-canvas-secondary p-3 font-mono text-[9px] text-canvas-muted border border-canvas-border">
                  ⚡ <strong className="text-canvas-text uppercase">Active Core Duty:</strong> {architectureTiers[activeTier].details}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Architecture system pipeline flow representation */}
            <div className="mt-8 border-t border-canvas-border pt-4 flex flex-wrap items-center justify-between gap-y-2">
              <div className="flex items-center space-x-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${activeTier === 'frontend' ? 'bg-canvas-text animate-pulse' : 'bg-canvas-text/15'}`} />
                <span className="font-mono text-[9px] text-canvas-muted font-bold uppercase tracking-wider">React View</span>
              </div>
              <div className="h-px bg-canvas-border flex-1 mx-3 border-dashed border-t" />
              <div className="flex items-center space-x-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${activeTier === 'backend' ? 'bg-canvas-text animate-pulse' : 'bg-canvas-text/15'}`} />
                <span className="font-mono text-[9px] text-canvas-muted font-bold uppercase tracking-wider">Node Service</span>
              </div>
              <div className="h-px bg-canvas-border flex-1 mx-3 border-dashed border-t" />
              <div className="flex items-center space-x-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${activeTier === 'ai' ? 'bg-canvas-text animate-pulse' : 'bg-canvas-text/15'}`} />
                <span className="font-mono text-[9px] text-canvas-muted font-bold uppercase tracking-wider">Embedding ML</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}

