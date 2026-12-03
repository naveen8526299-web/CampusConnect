import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Globe } from 'lucide-react';

const CampusGlobeWebGL = lazy(() => import('./CampusGlobeWebGL'));

interface CampusOrbit3DProps {
  colleges: { id: string; code: string; shortName: string }[];
  livePeersCount: number;
  className?: string;
}

function shouldUseStaticFallback(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (typeof navigator !== 'undefined') {
    const cores = navigator.hardwareConcurrency;
    if (typeof cores === 'number' && cores <= 2) return true;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (typeof mem === 'number' && mem <= 2) return true;
  }
  return false;
}

const StaticGradientGlobe: React.FC<{ collegesCount: number; livePeersCount: number }> = ({
  collegesCount,
  livePeersCount,
}) => (
  <div
    data-preserve-dark="true"
    className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_35%_30%,rgba(34,211,238,0.28),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(139,92,246,0.32),transparent_60%),linear-gradient(160deg,#080d1d,#050711)] p-4 text-center"
  >
    <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-cyan-400/35 bg-cyan-500/15 shadow-[0_0_28px_rgba(34,211,238,0.28)]">
      <Globe className="h-7 w-7 text-cyan-300" />
    </div>
    <p className="font-display text-xs font-bold text-white">{collegesCount} Campus Mesh</p>
    <p className="mt-0.5 font-mono text-[10px] text-cyan-300">{livePeersCount} Live Students</p>
  </div>
);

/**
 * Lazy-loaded Three.js 3D campus globe wrapper with automatic fallback for
 * reduced-motion, low-power devices, or missing WebGL contexts.
 */
export const CampusOrbit3D: React.FC<CampusOrbit3DProps> = ({
  colleges,
  livePeersCount,
  className = '',
}) => {
  const [fallbackMode, setFallbackMode] = useState<boolean>(() => shouldUseStaticFallback());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (mq.matches) setFallbackMode(true);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return (
    <div
      data-preserve-dark="true"
      className={`relative overflow-hidden select-none bg-[#050814] ${className}`}
    >
      {fallbackMode ? (
        <StaticGradientGlobe collegesCount={colleges.length} livePeersCount={livePeersCount} />
      ) : (
        <Suspense
          fallback={
            <StaticGradientGlobe collegesCount={colleges.length} livePeersCount={livePeersCount} />
          }
        >
          <CampusGlobeWebGL colleges={colleges} onFallback={() => setFallbackMode(true)} />
        </Suspense>
      )}
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-slate-950/85 px-2.5 py-0.5 font-mono text-[9px] text-slate-200 backdrop-blur-md">
        {fallbackMode ? `${colleges.length} CAMPUSES` : '3D WEBGL GLOBE'} • {livePeersCount} LIVE
      </div>
    </div>
  );
};
