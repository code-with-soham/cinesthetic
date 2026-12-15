import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, SkipForward } from 'lucide-react';
import { shouldBypassIntro } from '../utils/responsive.js';

export const CinematicIntro = ({ onComplete, children }) => {
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') return false;
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    try {
      if (window.localStorage.getItem('cinesthetic_intro_seen') === 'true') return false;
    } catch { /* Private browsing may disable storage. */ }
    if (shouldBypassIntro(window.location.search, prefersReducedMotion)) {
      return false;
    }
    return true;
  });

  const [step, setStep] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const playAmbientSwell = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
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

  const finishIntro = () => {
    try { localStorage.setItem('cinesthetic_intro_seen', 'true'); } catch { /* Storage unavailable. */ }
    setIsPlaying(false);
    if (onComplete) onComplete();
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

  useEffect(() => {
    const handleReplayEvent = () => {
      setStep(0);
      setIsPlaying(true);
    };
    window.addEventListener('replay_cinematic_intro', handleReplayEvent);
    return () => window.removeEventListener('replay_cinematic_intro', handleReplayEvent);
  }, []);

  return (
    <div className="cine-intro-root">
      <div
        className={`cine-intro-content ${
          isPlaying && step < 2 ? 'cine-intro-content--hidden' : ''
        }`}
      >
        {children}
      </div>

      <AnimatePresence>
        {isPlaying && (
          <motion.div
            key="cinematic-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="cine-intro-overlay"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: step >= 1 ? 1 : 0 }}
              transition={{ duration: 1.2 }}
              className="cine-intro-ambient"
            >
              <div
                className="cine-intro-light-leak"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,120,40,0.18) 0%, rgba(255,90,0,0.05) 50%, rgba(0,0,0,0) 80%)',
                }}
              />

              <div className="cine-intro-particles">
                {[...Array(14)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{
                      x: `${(i * 19) % 100}vw`,
                      y: `${(i * 23) % 100}vh`,
                      opacity: 0.2,
                      scale: 0.5 + (i % 3) * 0.4,
                    }}
                    animate={{
                      y: ['-10px', '20px', '-10px'],
                      x: ['-15px', '15px', '-15px'],
                      opacity: [0.2, 0.6, 0.2],
                    }}
                    transition={{
                      duration: 4 + (i % 4),
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="cine-intro-particle"
                  />
                ))}
              </div>

              <div className="cine-intro-vignette" />
            </motion.div>

            {/* Left Velvet Theater Curtain */}
            <motion.div
              initial={{ x: '0%', scaleX: 1 }}
              animate={{
                x: step >= 5 ? '-105%' : step >= 2 ? '-42%' : '0%',
                scaleX: step >= 2 ? 0.82 : 1,
              }}
              style={{ transformOrigin: '0% 50%', willChange: 'transform' }}
              transition={{
                duration: step >= 5 ? 1.0 : 1.7,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="cine-intro-curtain cine-intro-curtain--left"
            >
              <div
                className="cine-intro-curtain-fabric"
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
                  backgroundBlendMode: 'multiply',
                }}
              />
              <div
                className="cine-intro-curtain-sheen"
                style={{
                  background:
                    'radial-gradient(circle at 100% 50%, rgba(255,90,0,0.25) 0%, rgba(180,40,0,0.08) 45%, transparent 80%)',
                }}
              />
              <div className="cine-intro-curtain-valance" />
              <div className="cine-intro-curtain-seam cine-intro-curtain-seam--right" />
              <div className="cine-intro-curtain-glow cine-intro-curtain-glow--right" />
            </motion.div>

            {/* Right Velvet Theater Curtain */}
            <motion.div
              initial={{ x: '0%', scaleX: 1 }}
              animate={{
                x: step >= 5 ? '105%' : step >= 2 ? '42%' : '0%',
                scaleX: step >= 2 ? 0.82 : 1,
              }}
              style={{ transformOrigin: '100% 50%', willChange: 'transform' }}
              transition={{
                duration: step >= 5 ? 1.0 : 1.7,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="cine-intro-curtain cine-intro-curtain--right"
            >
              <div
                className="cine-intro-curtain-fabric"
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
                  backgroundBlendMode: 'multiply',
                }}
              />
              <div
                className="cine-intro-curtain-sheen"
                style={{
                  background:
                    'radial-gradient(circle at 0% 50%, rgba(255,90,0,0.25) 0%, rgba(180,40,0,0.08) 45%, transparent 80%)',
                }}
              />
              <div className="cine-intro-curtain-valance" />
              <div className="cine-intro-curtain-seam cine-intro-curtain-seam--left" />
              <div className="cine-intro-curtain-glow cine-intro-curtain-glow--left" />
            </motion.div>

            {/* Centered Brand Reveal */}
            <motion.div
              animate={{
                opacity: step >= 5 ? 0 : 1,
                scale: step >= 5 ? 1.05 : 1,
                y: step >= 5 ? -20 : 0,
              }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="cine-intro-center"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 10 }}
                animate={{
                  opacity: step >= 3 ? 1 : 0,
                  scale: step >= 3 ? 1 : 0.85,
                  y: step >= 3 ? 0 : 10,
                }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="cine-intro-logo-box">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: step >= 3 ? '200%' : '-100%' }}
                    transition={{ duration: 1.2, ease: 'easeInOut', delay: 0.2 }}
                    className="cine-intro-logo-sweep"
                  />
                  <span className="cine-intro-logo-letter font-display">C</span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{
                  opacity: step >= 4 ? 1 : 0,
                  y: step >= 4 ? 0 : 12,
                }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="cine-intro-title-card"
              >
                <span className="cine-intro-edition">VOL. II / EDITION 2026</span>
                <h1 className="cine-intro-heading font-display">
                  CINESTHETIC
                  <span className="cine-intro-archive font-serif-editorial">archive</span>
                </h1>
                <p className="cine-intro-subtitle font-serif-editorial">
                  Films, music and culture across India
                </p>
              </motion.div>
            </motion.div>

            {/* Top Controls */}
            <div className="cine-intro-controls">
              <button
                type="button"
                onClick={() => {
                  setAudioEnabled(!audioEnabled);
                  if (!audioEnabled) playAmbientSwell();
                }}
                className="cine-intro-audio-btn"
                title={audioEnabled ? 'Mute Sound' : 'Enable Sound'}
                aria-label={audioEnabled ? 'Mute Intro Sound' : 'Enable Intro Sound'}
              >
                {audioEnabled ? (
                  <Volume2 size={16} style={{ color: 'var(--brand-orange)' }} />
                ) : (
                  <VolumeX size={16} />
                )}
                <span className="cine-header-label-md" style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {audioEnabled ? 'Sound On' : 'Sound Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={finishIntro}
                className="cine-intro-skip-btn type-button"
              >
                <span>Skip Intro</span>
                <SkipForward size={14} />
              </button>
            </div>

            {/* Bottom Progress Indicator */}
            <div className="cine-intro-footer">
              <span className="cine-intro-tag cine-header-label-md">Indian Cinema & Live Events</span>
              <div className="cine-intro-progress-track">
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{
                    width:
                      step === 0
                        ? '5%'
                        : step === 1
                        ? '20%'
                        : step === 2
                        ? '45%'
                        : step === 3
                        ? '70%'
                        : step === 4
                        ? '90%'
                        : '100%',
                  }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  style={{ height: '100%', backgroundColor: 'var(--brand-orange)' }}
                />
              </div>
              <span className="cine-intro-tag cine-header-label-md">2026 Edition</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
