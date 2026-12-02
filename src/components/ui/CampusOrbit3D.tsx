import React, { useEffect, useRef, useState } from 'react';

interface OrbitNode {
  lat: number;
  lon: number;
  color: string;
  size: number;
  label?: string;
}

interface CampusOrbit3DProps {
  colleges: { id: string; code: string; shortName: string }[];
  livePeersCount: number;
  className?: string;
}

const NODE_COLORS = ['#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fbbf24'];

/**
 * Interactive 3D projected campus mesh constellation rendered via hardware-accelerated
 * 2D Canvas. Supports pointer drag rotation, IntersectionObserver pause, and reduced-motion.
 */
export const CampusOrbit3D: React.FC<CampusOrbit3DProps> = ({
  colleges,
  livePeersCount,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef({ yaw: 0.45, pitch: 0.32, dragging: false, lastX: 0, lastY: 0, velX: 0.004 });
  const visibleRef = useRef(true);
  const [canvasSupported, setCanvasSupported] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCanvasSupported(false);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const nodes: OrbitNode[] = [
      ...colleges.slice(0, 6).map((col, idx) => ({
        lat: ((idx * 37) % 100 - 50) * (Math.PI / 180),
        lon: (idx * (Math.PI * 2)) / Math.max(colleges.length, 3),
        color: NODE_COLORS[idx % NODE_COLORS.length],
        size: idx === 0 ? 4.8 : 3.6,
        label: col.code,
      })),
      ...Array.from({ length: 18 }).map((_, i) => ({
        lat: (Math.sin(i * 1.7) * 65 * Math.PI) / 180,
        lon: i * 1.15,
        color: NODE_COLORS[(i + 2) % NODE_COLORS.length],
        size: 1.8 + (i % 3) * 0.6,
      })),
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visibleRef.current = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(canvas);

    let rafId = 0;

    const drawFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 220;
      const h = rect.height || 220;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.36;

      ctx.clearRect(0, 0, w, h);

      // Core atmospheric halo
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.35);
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      halo.addColorStop(0.55, 'rgba(139, 92, 246, 0.11)');
      halo.addColorStop(1, 'rgba(5, 7, 17, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.35, 0, Math.PI * 2);
      ctx.fill();

      const { yaw, pitch } = rotRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const project = (x0: number, y0: number, z0: number) => {
        const x1 = x0 * cosY - z0 * sinY;
        const z1 = x0 * sinY + z0 * cosY;
        const y2 = y0 * cosP - z1 * sinP;
        const z2 = y0 * sinP + z1 * cosP;
        const persp = 2.8 / (2.8 - z2 * 0.75);
        return {
          x: cx + x1 * radius * persp,
          y: cy + y2 * radius * persp,
          z: z2,
          scale: persp,
        };
      };

      // Three tilted 3D orbital wireframe rings
      const rings = [
        { tiltX: 0.25, color: 'rgba(56, 189, 248, 0.28)' },
        { tiltX: -0.75, color: 'rgba(167, 139, 250, 0.24)' },
        { tiltX: 1.15, color: 'rgba(244, 114, 182, 0.18)' },
      ];
      for (const ring of rings) {
        ctx.beginPath();
        const steps = 44;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const rx = Math.cos(a);
          const ry = Math.sin(a) * Math.sin(ring.tiltX);
          const rz = Math.sin(a) * Math.cos(ring.tiltX);
          const p = project(rx, ry, rz);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Project nodes & sort back-to-front
      const projected = nodes
        .map((node) => {
          const rCos = Math.cos(node.lat);
          const x = rCos * Math.cos(node.lon);
          const y = Math.sin(node.lat);
          const z = rCos * Math.sin(node.lon);
          return { ...node, ...project(x, y, z) };
        })
        .sort((a, b) => a.z - b.z);

      // Connect nearby labeled campus hubs
      const hubs = projected.filter((n) => Boolean(n.label));
      for (let i = 0; i < hubs.length; i++) {
        const a = hubs[i];
        const b = hubs[(i + 1) % hubs.length];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Render nodes with depth alpha
      for (const p of projected) {
        const alpha = Math.max(0.28, Math.min(1, (p.z + 1.2) / 2));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.scale, 0, Math.PI * 2);
        ctx.fill();

        if (p.label && p.z > -0.25) {
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(p.label, p.x + 6, p.y + 3);
        }
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion && !rotRef.current.dragging) {
        rotRef.current.yaw += rotRef.current.velX;
        rotRef.current.velX += (0.004 - rotRef.current.velX) * 0.04;
      }
    };

    const loop = () => {
      if (visibleRef.current) {
        drawFrame();
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    };

    drawFrame();
    if (!reducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      io?.disconnect();
    };
  }, [colleges]);

  if (!canvasSupported) {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl border border-cyan-400/20 bg-slate-900/60 p-4 text-center text-xs text-cyan-200 ${className}`}
      >
        {colleges.length} Verified Campuses • {livePeersCount} Live Peers
      </div>
    );
  }

  return (
    <div className={`relative select-none ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        onPointerDown={(e) => {
          rotRef.current.dragging = true;
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
        }}
        onPointerMove={(e) => {
          if (!rotRef.current.dragging) return;
          const dx = e.clientX - rotRef.current.lastX;
          const dy = e.clientY - rotRef.current.lastY;
          rotRef.current.yaw += dx * 0.012;
          rotRef.current.pitch = Math.max(-1.1, Math.min(1.1, rotRef.current.pitch + dy * 0.01));
          rotRef.current.velX = Math.max(-0.04, Math.min(0.04, dx * 0.0018));
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
        }}
        onPointerUp={() => {
          rotRef.current.dragging = false;
        }}
        onPointerLeave={() => {
          rotRef.current.dragging = false;
        }}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        title="Drag to rotate 3D campus constellation"
      />
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-0.5 font-mono text-[9px] text-slate-300 backdrop-blur-md">
        DRAG 3D ORBIT • {livePeersCount} LIVE
      </div>
    </div>
  );
};
