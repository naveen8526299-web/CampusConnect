import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

interface HackathonToySceneProps {
  isVisible: boolean;
  celebrateCount: number;
  keyboardYawOffset: number;
  onTriggerCelebrate: () => void;
  onWebGLUnavailable: () => void;
}

interface BadgeSpec {
  id: string;
  symbol: string;
  label: string;
  bg: string;
  fg: string;
  ring: string;
  angleOffset: number;
  yOffset: number;
  radius: number;
}

const BADGE_SPECS: BadgeSpec[] = [
  { id: 'code', symbol: '</>', label: 'DEV', bg: '#083344', fg: '#5eead4', ring: '#22d3ee', angleOffset: 0.35, yOffset: -0.05, radius: 1.76 },
  { id: 'ai', symbol: 'AI', label: 'GEN', bg: '#2e1065', fg: '#e9d5ff', ring: '#c084fc', angleOffset: Math.PI * 0.5 + 0.35, yOffset: -0.22, radius: 1.84 },
  { id: 'iot', symbol: '⚡', label: 'IOT', bg: '#451a03', fg: '#fde68a', ring: '#fbbf24', angleOffset: Math.PI + 0.35, yOffset: 0.14, radius: 1.74 },
  { id: 'trophy', symbol: '★', label: 'WIN', bg: '#4c0519', fg: '#fbcfe8', ring: '#f472b6', angleOffset: Math.PI * 1.5 + 0.35, yOffset: -0.18, radius: 1.8 },
];

const CONFETTI_COLORS = ['#22d3ee', '#f43f5e', '#a855f7', '#fbbf24', '#34d399'];

function createBadgeTexture(spec: BadgeSpec): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = spec.bg;
    ctx.beginPath();
    ctx.roundRect(12, 12, 232, 232, 52);
    ctx.fill();

    ctx.lineWidth = 10;
    ctx.strokeStyle = spec.ring;
    ctx.beginPath();
    ctx.roundRect(18, 18, 220, 220, 48);
    ctx.stroke();

    ctx.fillStyle = spec.fg;
    ctx.font = 'bold 92px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.symbol, 128, 108);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(spec.label, 128, 194);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface ConfettiParticle {
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  colorIndex: number;
}

const ConfettiBurst: React.FC<{ burstKey: number }> = ({ burstKey }) => {
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const burstStartedAtRef = useRef<number>(-10);
  const lastKeyRef = useRef<number>(0);

  const particles = useMemo<ConfettiParticle[]>(() => {
    const out: ConfettiParticle[] = [];
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2 + (i % 3) * 0.25;
      const speed = 1.4 + ((i * 7) % 10) * 0.16;
      out.push({
        vx: Math.cos(angle) * speed,
        vy: 2.3 + ((i * 5) % 8) * 0.22,
        vz: Math.sin(angle) * speed,
        rx: 4 + (i % 5) * 1.4,
        ry: 5 + (i % 4) * 1.7,
        rz: 3 + (i % 6) * 1.1,
        sx: ((i % 7) - 3) * 0.08,
        sy: 0.45 + (i % 3) * 0.12,
        sz: ((i % 5) - 2) * 0.08,
        colorIndex: i % CONFETTI_COLORS.length,
      });
    }
    return out;
  }, []);

  const confettiGeo = useMemo(() => new THREE.BoxGeometry(0.11, 0.06, 0.018), []);
  const confettiMaterials = useMemo(
    () =>
      CONFETTI_COLORS.map(
        (color) =>
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.35,
            roughness: 0.35,
            metalness: 0.2,
          })
      ),
    []
  );

  useEffect(() => {
    return () => {
      confettiGeo.dispose();
      confettiMaterials.forEach((m) => m.dispose());
    };
  }, [confettiGeo, confettiMaterials]);

  useFrame(({ clock }) => {
    if (burstKey !== lastKeyRef.current && burstKey > 0) {
      lastKeyRef.current = burstKey;
      burstStartedAtRef.current = clock.getElapsedTime();
    }

    const elapsed = clock.getElapsedTime() - burstStartedAtRef.current;
    const active = elapsed >= 0 && elapsed < 2.2;

    for (let i = 0; i < particles.length; i++) {
      const m = meshRefs.current[i];
      if (!m) continue;
      if (!active) {
        m.visible = false;
        continue;
      }
      const p = particles[i];
      m.visible = true;
      m.position.set(
        p.sx + p.vx * elapsed,
        p.sy + p.vy * elapsed - 2.35 * elapsed * elapsed,
        p.sz + p.vz * elapsed
      );
      m.rotation.set(p.rx * elapsed, p.ry * elapsed, p.rz * elapsed);
      const shrink = elapsed > 1.5 ? Math.max(0.01, 1 - (elapsed - 1.5) / 0.7) : 1;
      m.scale.setScalar(shrink);
    }
  });

  return (
    <group>
      {particles.map((p, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          visible={false}
          geometry={confettiGeo}
          material={confettiMaterials[p.colorIndex]}
        />
      ))}
    </group>
  );
};

interface ToyRigProps {
  celebrateCount: number;
  keyboardYawOffset: number;
  onTriggerCelebrate: () => void;
}

const BlockyToyRig: React.FC<ToyRigProps> = ({
  celebrateCount,
  keyboardYawOffset,
  onTriggerCelebrate,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const badgeRefs = useRef<(THREE.Mesh | null)[]>([]);
  const celebrateUntilRef = useRef<number>(0);
  const lastCelebrateRef = useRef<number>(0);

  // Reusable beveled blocky vinyl toy geometries (disposed cleanly on unmount)
  const geos = useMemo(() => {
    return {
      head: new RoundedBoxGeometry(0.76, 0.72, 0.72, 4, 0.12),
      torso: new RoundedBoxGeometry(0.88, 0.86, 0.56, 4, 0.12),
      pocket: new RoundedBoxGeometry(0.54, 0.28, 0.12, 3, 0.04),
      hoodCollar: new RoundedBoxGeometry(0.92, 0.24, 0.62, 3, 0.08),
      arm: new RoundedBoxGeometry(0.24, 0.62, 0.24, 3, 0.07),
      hand: new RoundedBoxGeometry(0.22, 0.2, 0.22, 3, 0.07),
      leg: new RoundedBoxGeometry(0.32, 0.5, 0.34, 3, 0.07),
      shoe: new RoundedBoxGeometry(0.36, 0.2, 0.48, 3, 0.06),
      capCrown: new RoundedBoxGeometry(0.82, 0.34, 0.78, 4, 0.12),
      capVisor: new RoundedBoxGeometry(0.76, 0.09, 0.44, 3, 0.04),
      badgeTile: new RoundedBoxGeometry(0.46, 0.46, 0.09, 3, 0.07),
    };
  }, []);

  const badgeMaterials = useMemo(() => {
    return BADGE_SPECS.map((spec) => {
      const tex = createBadgeTexture(spec);
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: spec.ring,
        emissiveIntensity: 0.16,
        roughness: 0.3,
        metalness: 0.25,
      });
      const sideMat = new THREE.MeshStandardMaterial({
        color: spec.ring,
        emissive: spec.ring,
        emissiveIntensity: 0.3,
        roughness: 0.35,
        metalness: 0.4,
      });
      return { tex, mats: [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat] };
    });
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
      badgeMaterials.forEach(({ tex, mats }) => {
        tex.dispose();
        mats.forEach((m) => m.dispose());
      });
    };
  }, [geos, badgeMaterials]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (celebrateCount !== lastCelebrateRef.current && celebrateCount > 0) {
      lastCelebrateRef.current = celebrateCount;
      celebrateUntilRef.current = t + 1.5;
    }

    const celebrating = t < celebrateUntilRef.current;
    const celebrateProgress = celebrating ? (celebrateUntilRef.current - t) / 1.5 : 0;

    if (rootRef.current) {
      // Smooth pointer-follow rotation + subtle keyboard yaw offset
      const targetRotY = state.pointer.x * 0.62 + keyboardYawOffset + (celebrating ? Math.sin(celebrateProgress * Math.PI * 2) * 0.45 : 0);
      const targetRotX = -state.pointer.y * 0.18;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, 0.085);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, 0.085);

      // Gentle idle bob + excited hop when clicked
      const jumpArc = celebrating ? Math.abs(Math.sin(celebrateProgress * Math.PI * 3)) * 0.24 : 0;
      rootRef.current.position.y = Math.sin(t * 2.1) * 0.075 + jumpArc - 0.18;
    }

    if (headGroupRef.current) {
      headGroupRef.current.rotation.z = Math.sin(t * 1.8) * 0.05;
      headGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        headGroupRef.current.rotation.y,
        state.pointer.x * 0.25,
        0.1
      );
    }

    // Continuous friendly waving arm with celebratory double-speed wave
    if (rightArmRef.current) {
      const waveSpeed = celebrating ? 14.0 : 4.2;
      const waveAmp = celebrating ? 0.42 : 0.28;
      rightArmRef.current.rotation.z = -2.35 + Math.sin(t * waveSpeed) * waveAmp;
      rightArmRef.current.rotation.x = 0.22 + Math.cos(t * waveSpeed * 0.5) * 0.1;
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = 0.22 + Math.sin(t * 2.1 + 1.2) * 0.06;
    }

    // Orbiting hackathon icon badges around toy student
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y = t * 0.62;
    }

    BADGE_SPECS.forEach((spec, idx) => {
      const badge = badgeRefs.current[idx];
      if (!badge) return;
      const angle = spec.angleOffset;
      badge.position.set(
        Math.cos(angle) * spec.radius,
        spec.yOffset + Math.sin(t * 2.4 + idx * 1.4) * 0.12 + 0.15,
        Math.sin(angle) * spec.radius
      );
      badge.lookAt(0, badge.position.y, 6);
    });
  });

  return (
    <>
      <group
        ref={rootRef}
        onClick={(e) => {
          e.stopPropagation();
          onTriggerCelebrate();
        }}
      >
        {/* Glowing Smart-Campus Pedestal Plinth */}
        <mesh position={[0, -0.96, 0]} receiveShadow>
          <cylinderGeometry args={[0.92, 1.05, 0.14, 8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, -0.89, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.72, 0.88, 32]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#22d3ee"
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Blocky Sneakers + Legs */}
        <group position={[-0.22, -0.58, 0]}>
          <mesh geometry={geos.leg} castShadow>
            <meshStandardMaterial color="#1e293b" roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.24, 0.08]} geometry={geos.shoe} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.32, 0.08]}>
            <boxGeometry args={[0.37, 0.06, 0.49]} />
            <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.35} roughness={0.3} />
          </mesh>
        </group>

        <group position={[0.22, -0.58, 0]}>
          <mesh geometry={geos.leg} castShadow>
            <meshStandardMaterial color="#1e293b" roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.24, 0.08]} geometry={geos.shoe} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.32, 0.08]}>
            <boxGeometry args={[0.37, 0.06, 0.49]} />
            <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.35} roughness={0.3} />
          </mesh>
        </group>

        {/* Teal Vinyl Hoodie Torso */}
        <mesh position={[0, 0.02, 0]} geometry={geos.torso} castShadow receiveShadow>
          <meshStandardMaterial color="#0d9488" roughness={0.38} metalness={0.08} />
        </mesh>
        {/* Hoodie Kangaroo Pocket + Glow Badge + Drawstrings */}
        <mesh position={[0, -0.2, 0.25]} geometry={geos.pocket}>
          <meshStandardMaterial color="#0f766e" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.42, -0.04]} geometry={geos.hoodCollar}>
          <meshStandardMaterial color="#14b8a6" roughness={0.42} />
        </mesh>
        <mesh position={[-0.14, 0.2, 0.3]}>
          <cylinderGeometry args={[0.024, 0.024, 0.3, 8]} />
          <meshStandardMaterial color="#e2e8f0" emissive="#22d3ee" emissiveIntensity={0.2} />
        </mesh>
        <mesh position={[0.14, 0.2, 0.3]}>
          <cylinderGeometry args={[0.024, 0.024, 0.3, 8]} />
          <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0.2, 0.16, 0.28]}>
          <boxGeometry args={[0.18, 0.14, 0.04]} />
          <meshStandardMaterial color="#a855f7" emissive="#8b5cf6" emissiveIntensity={0.45} roughness={0.25} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.55, 0.26, 0]}>
          <mesh position={[0, -0.24, 0]} geometry={geos.arm} castShadow>
            <meshStandardMaterial color="#0d9488" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.56, 0]} geometry={geos.hand}>
            <meshStandardMaterial color="#f5c9a6" roughness={0.45} />
          </mesh>
        </group>

        {/* Articulated Waving Right Arm */}
        <group ref={rightArmRef} position={[0.56, 0.28, 0]}>
          <mesh position={[0, -0.24, 0]} geometry={geos.arm} castShadow>
            <meshStandardMaterial color="#14b8a6" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.57, 0]} geometry={geos.hand}>
            <meshStandardMaterial color="#f5c9a6" roughness={0.45} />
          </mesh>
        </group>

        {/* Blocky Vinyl Head & Cap */}
        <group ref={headGroupRef} position={[0, 0.86, 0]}>
          <mesh geometry={geos.head} castShadow>
            <meshStandardMaterial color="#f5c9a6" roughness={0.42} />
          </mesh>

          {/* Toy Glossy Eyes + Catchlights + Warm Smile */}
          <mesh position={[-0.16, 0.02, 0.35]}>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshStandardMaterial color="#090d16" roughness={0.1} metalness={0.2} />
          </mesh>
          <mesh position={[0.16, 0.02, 0.35]}>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshStandardMaterial color="#090d16" roughness={0.1} metalness={0.2} />
          </mesh>
          <mesh position={[-0.14, 0.04, 0.4]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.18, 0.04, 0.4]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, -0.14, 0.355]}>
            <boxGeometry args={[0.2, 0.055, 0.04]} />
            <meshStandardMaterial color="#e11d48" roughness={0.35} />
          </mesh>

          {/* Deep Violet Snapback Cap Crown + Visor Bill + Gold Top Button */}
          <group position={[0, 0.33, 0]} rotation={[-0.08, 0.06, -0.05]}>
            <mesh geometry={geos.capCrown} castShadow>
              <meshStandardMaterial color="#5b21b6" roughness={0.32} metalness={0.14} />
            </mesh>
            <mesh position={[0, -0.09, 0.42]} geometry={geos.capVisor} castShadow>
              <meshStandardMaterial color="#22d3ee" roughness={0.3} metalness={0.15} />
            </mesh>
            <mesh position={[0, 0.19, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.3} />
            </mesh>
          </group>
        </group>

        {/* Orbiting 3D Icon Badges */}
        <group ref={orbitGroupRef}>
          {BADGE_SPECS.map((spec, idx) => (
            <mesh
              key={spec.id}
              ref={(el) => {
                badgeRefs.current[idx] = el;
              }}
              geometry={geos.badgeTile}
              material={badgeMaterials[idx].mats}
              castShadow
            />
          ))}
        </group>

        {/* Click-to-Celebrate Confetti Particles */}
        <ConfettiBurst burstKey={celebrateCount} />
      </group>
    </>
  );
};

export const HackathonToyScene: React.FC<HackathonToySceneProps> = ({
  isVisible,
  celebrateCount,
  keyboardYawOffset,
  onTriggerCelebrate,
  onWebGLUnavailable,
}) => {
  return (
    <Canvas
      dpr={[1, 1.75]}
      shadows
      frameloop={isVisible ? 'always' : 'never'}
      camera={{ position: [0, 0.35, 4.45], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          'webglcontextlost',
          (e) => {
            e.preventDefault();
            onWebGLUnavailable();
          },
          { once: true }
        );
      }}
    >
      <ambientLight intensity={0.85} />
      <directionalLight position={[3.5, 5.5, 4]} intensity={1.7} color="#ffffff" castShadow />
      <pointLight position={[-3, 2.2, 2.5]} intensity={1.6} color="#22d3ee" />
      <pointLight position={[3, -1, -2]} intensity={1.4} color="#c084fc" />
      <BlockyToyRig
        celebrateCount={celebrateCount}
        keyboardYawOffset={keyboardYawOffset}
        onTriggerCelebrate={onTriggerCelebrate}
      />
    </Canvas>
  );
};

export default HackathonToyScene;
