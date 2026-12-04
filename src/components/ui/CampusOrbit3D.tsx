import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Globe, Play } from 'lucide-react';
import { inspectWebGLCapability } from '../../lib/webglCapability';

const CampusGlobeWebGL = lazy(() => import('./CampusGlobeWebGL'));

interface CampusOrbit3DProps {
  colleges: { id: string; code: string; shortName: string }[];
  livePeersCount: number;
  className?: string;
}

const StaticGradientGlobe: React.FC<{ collegesCount: number; livePeersCount: number }> = ({
  collegesCount,
  livePeersCount,
}) => (
  <div
    data-preserve-dark="true"
    className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_35%_30%,rgba(34,211,238,0.28),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(139,92,246,0.32),transparent_60%),linear-gradient(160deg,#080d1d,#050711)] p-4 text-center"
  >
    <div className="mb-2 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-cyan-400/35 bg-cyan-500/15 shadow-[0_0_28px_rgba(34,211,238,0.28)]">
      <Globe className="h-7 w-7 text-cyan-300" aria-hidden="true" />
    </div>
    <p className="font-display h-4 text-xs font-bold leading-4 text-white">{collegesCount} Campus Mesh</p>
    <p className="mt-0.5 h-3.5 font-mono text-[10px] leading-3.5 text-cyan-300">{livePeersCount} Live Students</p>
  </div>
);

/**
 * Lazy-loaded Three.js 3D campus globe wrapper with automatic static fallback on
 * reduced-motion, low-power, or software-WebGL environments, plus deferred idle mount.
 */
export const CampusOrbit3D: React.FC<CampusOrbit3DProps> = ({
  colleges,
  livePeersCount,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [cap, setCap] = useState(() => inspectWebGLCapability());
  const [manualOverride, setManualOverride] = useState(false);
  const [webGLFailed, setWebGLFailed] = useState(false);
  const [shouldMountWebGL, setShouldMountWebGL] = useState(false);

  const fallbackMode = webGLFailed || (cap.lowPowerOrSoftware && !manualOverride) || !cap.supported;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setCap(inspectWebGLCapability());
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (fallbackMode || shouldMountWebGL) return;
    const el = hostRef.current;
    if (!el || typeof window === 'undefined') return;

    let cancelled = false;
    let inView = false;

    const activate = () => {
      if (!cancelled && inView) {
        setShouldMountWebGL(true);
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
        { threshold: 0.05 }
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
  }, [fallbackMode, shouldMountWebGL]);

  return (
    <div
      ref={hostRef}
      data-preserve-dark="true"
      onPointerEnter={() => {
        if (!fallbackMode) setShouldMountWebGL(true);
      }}
      onClick={() => {
        if (!fallbackMode) setShouldMountWebGL(true);
      }}
      className={`relative overflow-hidden select-none bg-[#050814] ${className}`}
    >
      {fallbackMode || !shouldMountWebGL ? (
        <StaticGradientGlobe collegesCount={colleges.length} livePeersCount={livePeersCount} />
      ) : (
        <Suspense
          fallback={
            <StaticGradientGlobe collegesCount={colleges.length} livePeersCount={livePeersCount} />
          }
        >
          <CampusGlobeWebGL colleges={colleges} onFallback={() => setWebGLFailed(true)} />
        </Suspense>
      )}
      {cap.supported && fallbackMode && !cap.reducedMotion && !webGLFailed && (
        <button
          type="button"
          onClick={() => {
            setManualOverride(true);
            setShouldMountWebGL(true);
          }}
          aria-label="Enable 3D Campus Globe"
          className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-slate-950/90 px-2.5 py-1 font-mono text-[9px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
        >
          <Play className="h-2.5 w-2.5" /> 3D
        </button>
      )}
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-slate-950/85 px-2.5 py-0.5 font-mono text-[9px] text-slate-200 backdrop-blur-md">
        {fallbackMode
          ? `${colleges.length} CAMPUSES`
          : shouldMountWebGL
            ? '3D WEBGL GLOBE'
            : '3D READY'}{' '}
        • {livePeersCount} LIVE
      </div>
    </div>
  );
};
