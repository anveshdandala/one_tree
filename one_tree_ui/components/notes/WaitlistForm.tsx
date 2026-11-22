import React, { useState, useEffect } from 'react';
import { 
  Send, CheckCircle2, Users, ShieldCheck 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function WaitlistForm() {
  const [email, setEmail] = useState('');
  const [interest, setInterest] = useState('web-dev');
  const [submitted, setSubmitted] = useState(false);
  const [queueNumber, setQueueNumber] = useState(1402);
  const [loading, setLoading] = useState(false);

  // Check local state persistence
  useEffect(() => {
    const savedWaitlist = localStorage.getItem('knowledge-graph-waitlist-status');
    const savedQueue = localStorage.getItem('knowledge-graph-waitlist-queue');
    if (savedWaitlist === 'registered' && savedQueue) {
      setSubmitted(true);
      setQueueNumber(parseInt(savedQueue, 10));
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;

    setLoading(true);
    // Simulate real database integration response briefly
    setTimeout(() => {
      const randomQueueNum = Math.floor(Math.random() * 200) + 1240;
      setQueueNumber(randomQueueNum);
      setSubmitted(true);
      setLoading(false);
      localStorage.setItem('knowledge-graph-waitlist-status', 'registered');
      localStorage.setItem('knowledge-graph-waitlist-queue', randomQueueNum.toString());
    }, 850);
  };

  const handleReset = () => {
    localStorage.removeItem('knowledge-graph-waitlist-status');
    localStorage.removeItem('knowledge-graph-waitlist-queue');
    setEmail('');
    setSubmitted(false);
  };

  return (
    <section id="waitlist" className="border-t border-canvas-border bg-canvas-secondary/20 py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-250">
      <div className="mx-auto max-w-4xl relative animate-fade-in">
        <div className="rounded-none border border-canvas-border bg-canvas-card p-8 sm:p-12 shadow-sm flex flex-col items-center text-center transition-colors duration-250">
          
          <div className="inline-flex items-center space-x-1.5 bg-canvas-secondary border border-canvas-border px-3 py-1 text-[10px] font-mono font-bold tracking-widest text-canvas-muted uppercase">
            <Users className="h-3.5 w-3.5" />
            <span>EXECUTIVE WAITING LIST</span>
          </div>

          <h3 className="mt-5 font-sans text-3xl font-extrabold tracking-tight text-canvas-text sm:text-4xl transition-colors duration-250">
            Secure Early Access Privilege
          </h3>
          <p className="mx-auto mt-4 max-w-xl font-sans text-sm text-canvas-muted leading-relaxed transition-colors duration-250">
            Join our curated launch queue to receive staging environment keys as soon as collaborative graph boards and customized pathway generators go live.
          </p>

          <AnimatePresence mode="wait">
            {!submitted ? (
              <motion.form
                key="form"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                onSubmit={handleSubmit}
                className="mt-8 w-full max-w-md space-y-4"
              >
                {/* Interest Selectors */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'web-dev', label: 'Web Dev' },
                    { id: 'ai-ml', label: 'AI & ML' },
                    { id: 'career-prep', label: 'Careers' }
                  ].map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setInterest(it.id)}
                      className={`rounded-none border py-2.5 px-3 font-sans text-xs font-bold uppercase tracking-wider transition-all ${
                        interest === it.id
                          ? 'border-canvas-inverse-bg bg-canvas-inverse-bg text-canvas-inverse-text'
                          : 'border-canvas-border bg-canvas-card text-canvas-muted hover:text-canvas-text hover:bg-canvas-secondary'
                      } cursor-pointer`}
                    >
                      {it.label}
                    </button>
                  ))}
                </div>

                {/* Email Inputs */}
                <div className="flex flex-col sm:flex-row gap-2 mt-4">
                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 rounded-none bg-canvas-secondary border border-canvas-border px-4 py-3 text-sm text-canvas-text placeholder-canvas-dim focus:outline-none focus:ring-1 focus:ring-canvas-text focus:border-canvas-text font-sans"
                    disabled={loading}
                  />
                  <button
                    type="submit"
                    className="rounded-none bg-canvas-inverse-bg hover:opacity-90 active:scale-[0.98] transition-all px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-canvas-inverse-text flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                    disabled={loading}
                  >
                    {loading ? (
                      <span className="h-4 w-4 rounded-full border-2 border-canvas-inverse-text border-t-transparent animate-spin" />
                    ) : (
                      <>
                        <span>Join Queue</span>
                        <Send className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>

                {/* Secure Badge */}
                <div className="flex items-center justify-center space-x-1.5 text-[10px] text-canvas-muted font-mono mt-4">
                  <ShieldCheck className="h-3.5 w-3.5 text-canvas-dim" />
                  <span>Verified system. Decoupled workspace sync. No spam.</span>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="mt-8 flex flex-col items-center bg-canvas-secondary/50 border border-canvas-border p-6 max-w-md w-full rounded-none"
              >
                <div className="h-12 w-12 rounded-none bg-canvas-inverse-bg flex items-center justify-center text-canvas-inverse-text">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="mt-4 font-sans text-lg font-bold text-canvas-text">You are in the queue.</h4>
                <p className="mt-1.5 font-sans text-xs text-canvas-muted px-4 leading-relaxed">
                  Excellent. Invites will prioritize candidates according to the <strong className="font-bold text-canvas-text uppercase">{interest === 'web-dev' ? 'Web Developer' : interest === 'ai-ml' ? 'AI Researcher' : 'Career Candidate'}</strong> registry segment.
                </p>

                {/* Queue status visual block */}
                <div className="mt-5 bg-canvas-card border border-canvas-border rounded-none px-6 py-3 w-full flex items-center justify-between">
                  <div className="text-left">
                    <span className="font-mono text-[8px] text-canvas-dim uppercase tracking-widest font-bold font-mono">Your Rank</span>
                    <p className="font-sans text-lg font-extrabold text-canvas-text">#{queueNumber}</p>
                  </div>
                  <div className="h-8 w-px bg-canvas-border" />
                  <div className="text-right">
                    <span className="font-mono text-[8px] text-canvas-dim uppercase tracking-widest font-bold font-mono">Status tier</span>
                    <p className="font-mono text-[10px] font-bold text-canvas-text uppercase tracking-wider">Priority Beta</p>
                  </div>
                </div>

                {/* Clear local registration demo anchor */}
                <button
                  onClick={handleReset}
                  className="mt-4 font-mono text-[9px] text-canvas-muted hover:text-canvas-text transition-colors underline uppercase tracking-widest font-bold cursor-pointer"
                >
                  Clear Waitlist State
                </button>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </section>
  );
}

