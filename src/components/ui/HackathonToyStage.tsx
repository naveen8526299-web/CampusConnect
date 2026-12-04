import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { PartyPopper, Play, RotateCcw, RotateCw, Sparkles } from 'lucide-react';
import { inspectWebGLCapability } from '../../lib/webglCapability';

const HackathonToyScene = lazy(() => import('./HackathonToyScene'));

interface HackathonToyStageProps {
  className?: string;
  compact?: boolean;
  onCelebrate?: () => void;
}

class ToySceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const StaticToyPosterIllustration: React.FC<{ celebrated: boolean }> = ({ celebrated }) => (
  <div
    data-preserve-dark="true"
    className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_30%_25%,rgba(34,211,238,0.22),transparent_55%),radial-gradient(circle_at_75%_75%,rgba(139,92,246,0.26),transparent_60%),linear-gradient(155deg,#070b1a,#050814)] p-4"
  >
    <svg
      viewBox="0 0 320 260"
      role="img"
      aria-label="Illustrated CampusVerse blocky toy student mascot waving with hackathon icon badges"
      className="h-full max-h-[240px] w-full max-w-[300px] drop-shadow-[0_14px_26px_rgba(34,211,238,0.18)]"
    >
      {/* Pedestal glow ring */}
      <ellipse cx="160" cy="224" rx="76" ry="14" fill="#0f172a" stroke="#22d3ee" strokeWidth="3" />
      <ellipse cx="160" cy="222" rx="58" ry="8" fill="#0891b2" fillOpacity="0.25" />

      {/* Orbit rings & icon badges */}
      <ellipse cx="160" cy="136" rx="116" ry="42" fill="none" stroke="#22d3ee" strokeOpacity="0.25" strokeDasharray="5 5" />
      <g transform="translate(24,96)">
        <rect width="40" height="40" rx="10" fill="#083344" stroke="#22d3ee" strokeWidth="2.5" />
        <text x="20" y="25" textAnchor="middle" fill="#22d3ee" fontSize="13" fontWeight="bold" fontFamily="monospace">
          &lt;/&gt;
        </text>
      </g>
      <g transform="translate(256,88)">
        <rect width="40" height="40" rx="10" fill="#2e1065" stroke="#c084fc" strokeWidth="2.5" />
        <text x="20" y="25" textAnchor="middle" fill="#e879f9" fontSize="14" fontWeight="bold" fontFamily="sans-serif">
          AI
        </text>
      </g>
      <g transform="translate(42,166)">
        <rect width="36" height="36" rx="10" fill="#451a03" stroke="#f59e0b" strokeWidth="2.5" />
        <path
          d="M20 7L11 20h7l-2 9 9-13h-7l2-9z"
          fill="#fbbf24"
        />
      </g>
      <g transform="translate(242,168)">
        <rect width="36" height="36" rx="10" fill="#4c0519" stroke="#f43f5e" strokeWidth="2.5" />
        <path
          d="M18 8l2.9 6.1 6.7.9-4.9 4.7 1.2 6.7-5.9-3.2-5.9 3.2 1.2-6.7-4.9-4.7 6.7-.9L18 8z"
          fill="#fb7185"
        />
      </g>

      {/* Sneakers & Legs */}
      <rect x="130" y="176" width="22" height="34" rx="5" fill="#1e293b" />
      <rect x="168" y="176" width="22" height="34" rx="5" fill="#1e293b" />
      <rect x="126" y="202" width="30" height="14" rx="6" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" />
      <rect x="164" y="202" width="30" height="14" rx="6" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" />

      {/* Left Arm */}
      <rect x="100" y="122" width="18" height="44" rx="8" fill="#6d28d9" />
      <rect x="100" y="160" width="18" height="14" rx="6" fill="#f5c9a6" />

      {/* Waving Right Arm */}
      <g transform="translate(200,118) rotate(-42)">
        <rect x="0" y="-36" width="18" height="44" rx="8" fill="#7c3aed" />
        <rect x="0" y="-48" width="18" height="14" rx="6" fill="#f5c9a6" />
      </g>

      {/* Hoodie Torso */}
      <rect x="118" y="110" width="84" height="72" rx="14" fill="#6d28d9" />
      <rect x="134" y="144" width="52" height="24" rx="8" fill="#5b21b6" />
      <line x1="148" y1="114" x2="148" y2="136" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" />
      <line x1="172" y1="114" x2="172" y2="136" stroke="#f43f5e" strokeWidth="4" strokeLinecap="round" />

      {/* Head & Face */}
      <rect x="125" y="54" width="70" height="60" rx="14" fill="#f5c9a6" />
      <circle cx="146" cy="84" r="5" fill="#090d16" />
      <circle cx="174" cy="84" r="5" fill="#090d16" />
      <circle cx="147.5" cy="82.5" r="1.6" fill="#ffffff" />
      <circle cx="175.5" cy="82.5" r="1.6" fill="#ffffff" />
      <rect x="150" y="96" width="20" height="5" rx="2.5" fill="#e11d48" />

      {/* Snapback Cap */}
      <rect x="121" y="34" width="78" height="28" rx="12" fill="#06b6d4" />
      <rect x="148" y="52" width="60" height="10" rx="5" fill="#f43f5e" />
      <rect x="154" y="29" width="12" height="6" rx="3" fill="#fbbf24" />

      {/* Static celebration stars */}
      {celebrated && (
        <g>
          <circle cx="88" cy="48" r="5" fill="#22d3ee" />
          <circle cx="232" cy="44" r="5" fill="#fbbf24" />
          <rect x="106" y="26" width="9" height="5" rx="2" fill="#f43f5e" transform="rotate(24 110 28)" />
          <rect x="208" y="24" width="9" height="5" rx="2" fill="#34d399" transform="rotate(-18 212 26)" />
        </g>
      )}
    </svg>
  </div>
);

/**
 * Lazy-loaded React Three Fiber toy student character stage with off-screen + tab-hidden pause,
 * low-power / software-WebGL / reduced-motion static fallback, and accessible keyboard controls.
 */
export const HackathonToyStage: React.FC<HackathonToyStageProps> = ({
  className = '',
  compact = false,
  onCelebrate,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [cap, setCap] = useState(() => inspectWebGLCapability());
  const [manualOverride, setManualOverride] = useState(false);
  const [webGLFailed, setWebGLFailed] = useState(false);
  const [shouldMount3D, setShouldMount3D] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [celebrateCount, setCelebrateCount] = useState(0);
  const [keyboardYawOffset, setKeyboardYawOffset] = useState(0);

  const fallbackMode = webGLFailed || (cap.lowPowerOrSoftware && !manualOverride) || !cap.supported;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setCap(inspectWebGLCapability());
    mq.addEventListener?.('change', syncMotion);
    return () => mq.removeEventListener?.('change', syncMotion);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let inViewport = true;
    const updateVisibility = () => setIsVisible(inViewport && !document.hidden);
    const observer = new IntersectionObserver(
      (entries) => {
        inViewport = Boolean(entries[0]?.isIntersecting);
        updateVisibility();
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (fallbackMode || shouldMount3D) return;
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    let cancelled = false;
    let inView = false;

    const activate = () => {
      if (!cancelled && inView) {
        setShouldMount3D(true);
      }
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown'];
    const onInteract = () => activate();
    for (const evt of events) {
      window.addEventListener(evt, onInteract, { once: true, passive: true });
    }

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inView = Boolean(entries[0]?.isIntersecting);
        },
        { threshold: 0.1 }
      );
      io.observe(el);
    } else {
      inView = true;
    }

    return () => {
      cancelled = true;
      io?.disconnect();
      for (const evt of events) {
        window.removeEventListener(evt, onInteract);
      }
    };
  }, [fallbackMode, shouldMount3D]);

  const triggerCelebrate = () => {
    if (!fallbackMode) setShouldMount3D(true);
    setCelebrateCount((c) => c + 1);
    onCelebrate?.();
  };

  return (
    <div
      ref={containerRef}
      data-preserve-dark="true"
      onPointerEnter={() => {
        if (!fallbackMode) setShouldMount3D(true);
      }}
      className={`group relative overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#050814] select-none ${
        compact ? 'h-64 sm:h-72' : 'h-72 sm:h-80 lg:h-96'
      } ${className}`}
    >
      {/* Interactive 3D Canvas or Static Fallback */}
      <div
        className="h-full w-full cursor-pointer"
        onClick={triggerCelebrate}
        aria-hidden="true"
      >
        {fallbackMode || !shouldMount3D ? (
          <StaticToyPosterIllustration celebrated={celebrateCount > 0} />
        ) : (
          <ToySceneErrorBoundary fallback={<StaticToyPosterIllustration celebrated={celebrateCount > 0} />}>
            <Suspense fallback={<StaticToyPosterIllustration celebrated={celebrateCount > 0} />}>
              <HackathonToyScene
                isVisible={isVisible}
                celebrateCount={celebrateCount}
                keyboardYawOffset={keyboardYawOffset}
                onTriggerCelebrate={triggerCelebrate}
                onWebGLUnavailable={() => setWebGLFailed(true)}
              />
            </Suspense>
          </ToySceneErrorBoundary>
        )}
      </div>

      {/* Top HUD Mode Chip */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-slate-950/85 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 backdrop-blur-md">
        <Sparkles className="h-3 w-3 text-cyan-300" aria-hidden="true" />
        {fallbackMode ? 'STATIC POSTER MODE' : shouldMount3D ? 'R3F 3D TOY MASCOT' : '3D READY • MOVE OR TAP'}
      </div>

      {cap.supported && fallbackMode && !cap.reducedMotion && !webGLFailed && (
        <button
          type="button"
          onClick={() => {
            setManualOverride(true);
            setShouldMount3D(true);
          }}
          aria-label="Enable 3D Toy Mascot scene"
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-slate-950/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
        >
          <Play className="h-3 w-3" /> Enable 3D
        </button>
      )}

      {/* Keyboard Accessible Action Bar */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={triggerCelebrate}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-fuchsia-400/40 bg-slate-950/90 px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg backdrop-blur-md transition hover:border-cyan-400 hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <PartyPopper className="h-3.5 w-3.5 text-amber-300" />
          <span>{celebrateCount > 0 ? 'Confetti Burst! Again' : 'Click Toy or Celebrate'}</span>
        </button>

        {!fallbackMode && (
          <div className="flex items-center gap-1" role="group" aria-label="Rotate 3D mascot">
            <button
              type="button"
              onClick={() => {
                setShouldMount3D(true);
                setKeyboardYawOffset((y) => y - 0.5);
              }}
              aria-label="Rotate 3D toy character left"
              className="rounded-full border border-white/15 bg-slate-950/85 p-2 text-slate-200 backdrop-blur-md transition hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShouldMount3D(true);
                setKeyboardYawOffset((y) => y + 0.5);
              }}
              aria-label="Rotate 3D toy character right"
              className="rounded-full border border-white/15 bg-slate-950/85 p-2 text-slate-200 backdrop-blur-md transition hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
