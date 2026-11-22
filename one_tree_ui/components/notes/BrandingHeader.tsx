import { Compass } from 'lucide-react';

interface BrandingHeaderProps {
  onScrollToDemo: () => void;
  onScrollToWaitlist: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  currentRoute: 'landing' | 'home' | 'graph';
  onNavigate: (route: 'landing' | 'home' | 'graph') => void;
}

export default function BrandingHeader({ 
  onScrollToDemo, 
  onScrollToWaitlist, 
  theme, 
  onToggleTheme,
  currentRoute,
  onNavigate
}: BrandingHeaderProps) {
  return (
    <header className="sticky top-0 z-50 h-20 border-b border-canvas-border bg-canvas-bg/90 backdrop-blur-md px-4 sm:px-8 lg:px-12 flex items-center justify-between transition-colors duration-200">
      {/* Brand Logo with the minimal rotated square from the design spec */}
      <div 
        onClick={() => onNavigate('landing')}
        className="flex items-center gap-3 animate-fade-in cursor-pointer select-none"
      >
        <div className="w-8 h-8 border-2 border-canvas-text flex items-center justify-center bg-transparent">
          <div className="w-3.5 h-3.5 bg-canvas-text rotate-45 transition-transform duration-1000 hover:rotate-225"></div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-sans font-extrabold tracking-tighter text-lg uppercase text-canvas-text">OneTree</span>
            <span className="font-mono text-[9px] font-bold tracking-widest text-canvas-muted bg-canvas-secondary border border-canvas-border px-1.5 py-0.5 rounded uppercase">
              {currentRoute === 'graph' ? 'GRAPH CANVAS' : currentRoute === 'home' ? 'PATHWAYS' : 'LANDING'}
            </span>
          </div>
          <p className="font-mono text-[9px] text-canvas-dim tracking-wide uppercase">Interactive Skill Maps</p>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center space-x-4 sm:space-x-6">
        {/* Toggle back and forth build views */}
        <button
          onClick={() => {
            if (currentRoute === 'landing') {
              onNavigate('home');
            } else {
              onNavigate('landing');
            }
          }}
          className="px-3 py-2 border border-purple-500/20 bg-purple-500/5 text-purple-400 hover:bg-purple-500/10 font-mono text-[9px] font-bold tracking-widest uppercase transition-all duration-200 active:scale-[0.97] cursor-pointer"
        >
          {currentRoute !== 'landing' ? '← Back to Landing' : 'Launch OneTree UI →'}
        </button>

        {currentRoute === 'landing' && (
          <button
            onClick={onScrollToDemo}
            className="hidden font-mono text-xs font-bold uppercase tracking-widest text-canvas-muted hover:text-canvas-text transition-colors duration-200 sm:inline-block cursor-pointer"
          >
            Visual Canvas
          </button>
        )}

        {/* Minimalist Theme Control */}
        <button
          onClick={onToggleTheme}
          className="px-3 py-2 border border-canvas-border hover:border-canvas-text font-mono text-[9px] font-bold tracking-widest text-canvas-text bg-transparent hover:bg-canvas-secondary transition-all duration-200 active:scale-[0.97] cursor-pointer flex items-center gap-1.5"
          aria-label="Toggle Theme Mode"
        >
          <span>THEME:</span>
          <span className="text-canvas-muted">{theme === 'dark' ? '☼ NOIR' : '☾ LIGHT'}</span>
        </button>
        
        <button
          onClick={onScrollToWaitlist}
          className="px-4 sm:px-5 py-2 border-2 border-canvas-inverse-bg text-[11px] font-bold uppercase tracking-widest text-canvas-inverse-text bg-canvas-inverse-bg hover:opacity-85 transition-all duration-200 active:scale-[0.97] cursor-pointer"
        >
          Secure Beta Access
        </button>
      </div>
    </header>
  );
}

