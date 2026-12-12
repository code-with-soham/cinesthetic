import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, SkipForward } from 'lucide-react';
import { shouldBypassIntro } from '../utils/responsive';

interface CinematicIntroProps {
  onComplete?: () => void;
  children: React.ReactNode;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete, children }) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (shouldBypassIntro(window.location.search, prefersReducedMotion)) {
      return false;
    }
    return true;
  });

  const [step, setStep] = useState<number>(0);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);

  // Play audio swell using Web Audio API if enabled
  const playAmbientSwell = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(55, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 2.5);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 1.5);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 3.6);
    } catch {
      // Ignore audio autoplay restrictions gracefully
    }
  };

  useEffect(() => {
    if (!isPlaying) return;

    const timer1 = setTimeout(() => setStep(1), 500);
    const timer2 = setTimeout(() => {
      setStep(2);
      if (audioEnabled) playAmbientSwell();
    }, 800);
    const timer3 = setTimeout(() => setStep(3), 1900);
    const timer4 = setTimeout(() => setStep(4), 2600);
    const timer5 = setTimeout(() => setStep(5), 3300);
    const timer6 = setTimeout(() => {
      finishIntro();
    }, 4400);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
      clearTimeout(timer6);
    };
  }, [isPlaying, audioEnabled]);

  const finishIntro = () => {
    localStorage.setItem('cinesthetic_intro_seen', 'true');
    setIsPlaying(false);
    if (onComplete) onComplete();
  };

  const handleSkip = () => {
    finishIntro();
  };

  // Helper to re-trigger intro (callable externally via custom event)
  useEffect(() => {
    const handleReplayEvent = () => {
      setStep(0);
      setIsPlaying(true);
    };
    window.addEventListener('replay_cinematic_intro', handleReplayEvent);
    return () => window.removeEventListener('replay_cinematic_intro', handleReplayEvent);
  }, []);

  return (
    <div className="relative w-full min-h-screen">
      {/* Homepage Children rendered underneath - reveals as curtains part */}
      <div className={isPlaying ? (step < 2 ? 'opacity-0 scale-[0.98] pointer-events-none transition-all duration-1000 ease-out' : 'opacity-100 scale-100 transition-all duration-1000 ease-out') : 'opacity-100'}>
        {children}
      </div>

      {/* Intro Overlay Curtain & Reveal Screen */}
      <AnimatePresence>
        {isPlaying && (
          <motion.div
            key="cinematic-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 overflow-hidden bg-transparent flex items-center justify-center select-none pointer-events-none"
          >
            {/* Ambient Background & Volumetric Light Glow */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: step >= 1 ? 1 : 0 }}
              transition={{ duration: 1.2 }}
              className="absolute inset-0 pointer-events-none z-0"
            >
              {/* Soft Warm Radial Light Leak */}
              <div 
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(700px,140vw)] h-[min(700px,140vw)] rounded-full blur-[120px] sm:blur-[140px] transition-all duration-1000 pointer-events-none"
                style={{
                  background: 'radial-gradient(circle, rgba(255,120,40,0.18) 0%, rgba(255,90,0,0.05) 50%, rgba(0,0,0,0) 80%)'
                }}
              />
              
              {/* Floating Dust Particles (lighter count on mobile) */}
              <div className="absolute inset-0 opacity-40 mix-blend-screen pointer-events-none hidden sm:block">
                {[...Array(14)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{
                      x: `${(i * 19) % 100}vw`,
                      y: `${(i * 23) % 100}vh`,
                      opacity: 0.2,
                      scale: 0.5 + (i % 3) * 0.4
                    }}
                    animate={{
                      y: ['-10px', '20px', '-10px'],
                      x: ['-15px', '15px', '-15px'],
                      opacity: [0.2, 0.6, 0.2]
                    }}
                    transition={{
                      duration: 4 + (i % 4),
                      repeat: Infinity,
                      ease: 'easeInOut'
                    }}
                    className="absolute w-1.5 h-1.5 rounded-full bg-[var(--brand-orange)]/60 blur-[0.5px]"
                  />
                ))}
              </div>

              {/* Edge Vignette */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.7)_100%)] pointer-events-none" />
            </motion.div>

            {/* Left Natural Velvet Theater Curtain Panel */}
            <motion.div
              initial={{ x: '0%', scaleX: 1 }}
              animate={{ 
                x: step >= 5 ? '-105%' : step >= 2 ? '-42%' : '0%',
                scaleX: step >= 2 ? 0.82 : 1
              }}
              style={{ transformOrigin: '0% 50%', willChange: 'transform' }}
              transition={{ 
                duration: step >= 5 ? 1.0 : 1.7, 
                ease: [0.16, 1, 0.3, 1] 
              }}
              className="absolute top-0 bottom-0 left-0 w-1/2 z-20 overflow-hidden shadow-[25px_0_60px_rgba(0,0,0,0.95)] pointer-events-none"
            >
              <div 
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{
                  background: `
                    repeating-linear-gradient(
                      90deg,
                      #060505 0px,
                      #120e0d 14px,
                      #221a18 28px,
                      #15100f 42px,
                      #060505 56px
                    ),
                    linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 15%, transparent 85%, rgba(0,0,0,0.9) 100%)
                  `,
                  backgroundBlendMode: 'multiply'
                }}
              />
              <div 
                className="absolute inset-0 opacity-40 mix-blend-screen pointer-events-none"
                style={{
                  background: 'radial-gradient(circle at 100% 50%, rgba(255,90,0,0.25) 0%, rgba(180,40,0,0.08) 45%, transparent 80%)'
                }}
              />
              <div className="absolute top-0 inset-x-0 h-8 bg-gradient-to-b from-black via-black/80 to-transparent border-b border-amber-900/20" />
              <div className="absolute top-0 bottom-0 right-0 w-[2px] bg-gradient-to-b from-amber-500/10 via-[var(--brand-orange)] to-amber-500/10 shadow-[0_0_15px_rgba(255,90,0,0.8)]" />
              <div className="absolute top-0 bottom-0 right-0 w-12 bg-gradient-to-l from-[var(--brand-orange)]/20 to-transparent opacity-80" />
            </motion.div>

            {/* Right Natural Velvet Theater Curtain Panel */}
            <motion.div
              initial={{ x: '0%', scaleX: 1 }}
              animate={{ 
                x: step >= 5 ? '105%' : step >= 2 ? '42%' : '0%',
                scaleX: step >= 2 ? 0.82 : 1
              }}
              style={{ transformOrigin: '100% 50%', willChange: 'transform' }}
              transition={{ 
                duration: step >= 5 ? 1.0 : 1.7, 
                ease: [0.16, 1, 0.3, 1] 
              }}
              className="absolute top-0 bottom-0 right-0 w-1/2 z-20 overflow-hidden shadow-[-25px_0_60px_rgba(0,0,0,0.95)] pointer-events-none"
            >
              <div 
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{
                  background: `
                    repeating-linear-gradient(
                      90deg,
                      #060505 0px,
                      #15100f 14px,
                      #221a18 28px,
                      #120e0d 42px,
                      #060505 56px
                    ),
                    linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 15%, transparent 85%, rgba(0,0,0,0.9) 100%)
                  `,
                  backgroundBlendMode: 'multiply'
                }}
              />
              <div 
                className="absolute inset-0 opacity-40 mix-blend-screen pointer-events-none"
                style={{
                  background: 'radial-gradient(circle at 0% 50%, rgba(255,90,0,0.25) 0%, rgba(180,40,0,0.08) 45%, transparent 80%)'
                }}
              />
              <div className="absolute top-0 inset-x-0 h-8 bg-gradient-to-b from-black via-black/80 to-transparent border-b border-amber-900/20" />
              <div className="absolute top-0 bottom-0 left-0 w-[2px] bg-gradient-to-b from-amber-500/10 via-[var(--brand-orange)] to-amber-500/10 shadow-[0_0_15px_rgba(255,90,0,0.8)]" />
              <div className="absolute top-0 bottom-0 left-0 w-12 bg-gradient-to-r from-[var(--brand-orange)]/20 to-transparent opacity-80" />
            </motion.div>

            {/* Centered Brand Sculpted Reveal Content */}
            <motion.div 
              animate={{ 
                opacity: step >= 5 ? 0 : 1,
                scale: step >= 5 ? 1.05 : 1,
                y: step >= 5 ? -20 : 0
              }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex flex-col items-center justify-center text-center px-4 w-full max-w-md pointer-events-none"
            >
              
              {/* Sculpted Brand Logo Icon */}
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 10 }}
                animate={{ 
                  opacity: step >= 3 ? 1 : 0, 
                  scale: step >= 3 ? 1 : 0.85,
                  y: step >= 3 ? 0 : 10
                }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="relative mb-5 sm:mb-6 group"
              >
                <div className="w-16 h-16 xs:w-20 xs:h-20 sm:w-24 sm:h-24 rounded-card bg-[#0d0d0d]/90 backdrop-blur-md border border-[var(--brand-orange)]/50 flex items-center justify-center shadow-[0_0_50px_rgba(0,0,0,0.9)] relative overflow-hidden">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: step >= 3 ? '200%' : '-100%' }}
                    transition={{ duration: 1.2, ease: 'easeInOut', delay: 0.2 }}
                    className="absolute inset-y-0 w-12 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 pointer-events-none"
                  />
                  <span className="font-display font-semibold text-3xl xs:text-4xl sm:text-5xl text-[var(--brand-orange)] drop-shadow-[0_2px_10px_rgba(255,90,0,0.5)]">
                    C
                  </span>
                </div>
              </motion.div>

              {/* Brand Name Typography */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ 
                  opacity: step >= 4 ? 1 : 0, 
                  y: step >= 4 ? 0 : 12 
                }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-1.5 sm:space-y-2 w-full max-w-[92vw] sm:max-w-sm bg-black/50 backdrop-blur-sm px-4 xs:px-6 py-3.5 rounded-card border border-white/10 shadow-2xl"
              >
                <span className="text-[10px] font-mono font-medium tracking-[0.14em] uppercase text-[var(--brand-orange)] block tabular-nums">
                  VOL. II / EDITION 2026
                </span>
                <h1 className="font-display font-semibold text-[clamp(1.35rem,6vw,2.25rem)] tracking-[-0.025em] text-[#F5F5F5] leading-tight">
                  CINESTHETIC<span className="font-serif-editorial font-normal text-zinc-300 ml-1.5 lowercase">archive</span>
                </h1>
                <p className="text-xs sm:text-sm font-serif-editorial text-zinc-300 pt-0.5">
                  Private Curated Cinema & Stage Experiences
                </p>
              </motion.div>

            </motion.div>

            {/* Top Controls: Audio Toggle & Skip Intro (Safe-area aware) */}
            <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[var(--gutter-x)] z-30 flex items-center gap-2 sm:gap-3 pointer-events-auto">
              <button
                onClick={() => {
                  setAudioEnabled(!audioEnabled);
                  if (!audioEnabled) playAmbientSwell();
                }}
                className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white/80 hover:text-white hover:bg-black/80 transition-all cursor-pointer text-xs flex items-center justify-center gap-1.5 shadow-lg"
                title={audioEnabled ? 'Mute Sound' : 'Enable Sound'}
                aria-label={audioEnabled ? 'Mute Intro Sound' : 'Enable Intro Sound'}
              >
                {audioEnabled ? <Volume2 className="w-4 h-4 text-[var(--brand-orange)]" /> : <VolumeX className="w-4 h-4" />}
                <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-[0.08em]">{audioEnabled ? 'Sound On' : 'Sound Off'}</span>
              </button>

              <button
                onClick={handleSkip}
                className="min-h-[44px] px-4 py-2 rounded-full bg-[var(--brand-orange)]/20 backdrop-blur-md border border-[var(--brand-orange)]/50 text-[var(--brand-orange)] hover:bg-[var(--brand-orange)] hover:text-black transition-all cursor-pointer type-button text-xs flex items-center gap-1.5 shadow-xl whitespace-nowrap"
              >
                <span>Skip Intro</span>
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Bottom Progress Indicator Bar */}
            <div className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] inset-x-[var(--gutter-x)] z-30 flex items-center justify-center sm:justify-between gap-3 text-[10px] font-mono tracking-[0.1em] uppercase text-zinc-400 pointer-events-none tabular-nums">
              <span className="hidden sm:inline-block bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-badge border border-white/10 whitespace-nowrap">
                IMAX Archive Experience
              </span>
              <div className="w-40 sm:w-48 h-1 rounded-full bg-white/20 backdrop-blur-sm overflow-hidden border border-white/10">
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: step === 0 ? '5%' : step === 1 ? '20%' : step === 2 ? '45%' : step === 3 ? '70%' : step === 4 ? '90%' : '100%' }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full bg-[var(--brand-orange)]"
                />
              </div>
              <span className="hidden sm:inline-block bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-badge border border-white/10 whitespace-nowrap">
                2026 Edition
              </span>
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
