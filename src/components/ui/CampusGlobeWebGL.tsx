import React, { useEffect, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  WireframeGeometry,
} from 'three';

interface CampusGlobeWebGLProps {
  colleges: { id: string; code: string; shortName: string }[];
  onFallback: () => void;
}

/**
 * Interactive Three.js WebGL 3D campus globe & floating node network.
 * Features capped pixel ratio, IntersectionObserver off-screen pause,
 * cursor parallax + drag rotation, and full GPU cleanup on unmount.
 */
const CampusGlobeWebGL: React.FC<CampusGlobeWebGLProps> = ({ colleges, onFallback }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Test WebGL support gracefully before initializing Three.js renderer
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      onFallback();
      return;
    }

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallback();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    const width = container.clientWidth || 260;
    const height = container.clientHeight || 200;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = 3.55;

    const rootGroup = new Group();
    scene.add(rootGroup);

    // 1. Geodesic wireframe globe core
    const globeGeo = new IcosahedronGeometry(1.08, 2);
    const wireGeo = new WireframeGeometry(globeGeo);
    const wireMat = new LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.24,
    });
    const wireMesh = new LineSegments(wireGeo, wireMat);
    rootGroup.add(wireMesh);

    // 2. Inner translucent core sphere
    const innerGeo = new SphereGeometry(0.84, 24, 24);
    const innerMat = new MeshBasicMaterial({
      color: 0x4f46e5,
      transparent: true,
      opacity: 0.14,
    });
    const innerMesh = new Mesh(innerGeo, innerMat);
    rootGroup.add(innerMesh);

    // 3. Tilted dual orbital rings
    const ringGeoA = new TorusGeometry(1.42, 0.008, 12, 72);
    const ringMatA = new MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
    });
    const ringA = new Mesh(ringGeoA, ringMatA);
    ringA.rotation.x = Math.PI / 2.6;
    ringA.rotation.y = 0.25;
    rootGroup.add(ringA);

    const ringGeoB = new TorusGeometry(1.56, 0.007, 12, 72);
    const ringMatB = new MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.32,
    });
    const ringB = new Mesh(ringGeoB, ringMatB);
    ringB.rotation.x = -Math.PI / 3.2;
    ringB.rotation.z = 0.4;
    rootGroup.add(ringB);

    // 4. Campus Hub Glowing Nodes + Network Connections
    const palette = [0x22d3ee, 0xa78bfa, 0xf472b6, 0x34d399, 0xfbbf24];
    const nodeGeo = new SphereGeometry(0.068, 16, 16);
    const nodeMaterials: MeshBasicMaterial[] = [];
    const hubVectors: Vector3[] = [];

    const totalHubs = Math.max(colleges.length, 6);
    for (let i = 0; i < totalHubs; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / totalHubs);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.2;
      const pos = new Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      hubVectors.push(pos);

      const mat = new MeshBasicMaterial({ color: palette[i % palette.length] });
      nodeMaterials.push(mat);
      const mesh = new Mesh(nodeGeo, mat);
      mesh.position.copy(pos);
      rootGroup.add(mesh);
    }

    // Star/node cloud points
    const particleCount = 90;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const rad = 1.28 + Math.random() * 0.52;
      positions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = rad * Math.cos(phi);
      positions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    }
    const ptsGeo = new BufferGeometry();
    ptsGeo.setAttribute('position', new BufferAttribute(positions, 3));
    const ptsMat = new PointsMaterial({
      color: 0x67e8f9,
      size: 0.032,
      transparent: true,
      opacity: 0.72,
    });
    const points = new Points(ptsGeo, ptsMat);
    rootGroup.add(points);

    // Connect adjacent campus hub nodes
    const linkPoints: Vector3[] = [];
    for (let i = 0; i < hubVectors.length; i++) {
      linkPoints.push(hubVectors[i], hubVectors[(i + 1) % hubVectors.length]);
      linkPoints.push(hubVectors[i], hubVectors[(i + 2) % hubVectors.length]);
    }
    const linksGeo = new BufferGeometry().setFromPoints(linkPoints);
    const linksMat = new LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
    });
    const links = new LineSegments(linksGeo, linksMat);
    rootGroup.add(links);

    // Pointer cursor parallax & drag rotation
    let pointerX = 0;
    let pointerY = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let userYaw = 0.4;
    let userPitch = 0.25;
    let inViewport = true;
    let rafId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.35;
      if (dragging) {
        userYaw += (e.clientX - lastX) * 0.01;
        userPitch = Math.max(-1.1, Math.min(1.1, userPitch + (e.clientY - lastY) * 0.01));
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const stopDrag = () => {
      dragging = false;
    };

    const el = renderer.domElement;
    el.addEventListener('pointermove', handlePointerMove);
    el.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', stopDrag);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(rafId);
      onFallback();
    };
    el.addEventListener('webglcontextlost', onContextLost);

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || 260;
      const h = container.clientHeight || 200;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inViewport = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(container);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!inViewport || document.hidden) return;
      if (!dragging) {
        userYaw += 0.0045;
      }
      rootGroup.rotation.y += (userYaw + pointerX - rootGroup.rotation.y) * 0.1;
      rootGroup.rotation.x += (userPitch + pointerY - rootGroup.rotation.x) * 0.1;
      ringA.rotation.z += 0.0025;
      ringB.rotation.y -= 0.002;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      io?.disconnect();
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', stopDrag);
      el.removeEventListener('webglcontextlost', onContextLost);

      globeGeo.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ringGeoA.dispose();
      ringMatA.dispose();
      ringGeoB.dispose();
      ringMatB.dispose();
      nodeGeo.dispose();
      nodeMaterials.forEach((m) => m.dispose());
      ptsGeo.dispose();
      ptsMat.dispose();
      linksGeo.dispose();
      linksMat.dispose();
      renderer.dispose();
      if (el.parentNode === container) container.removeChild(el);
    };
  }, [colleges, onFallback]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
      title="Drag or move cursor to interact with 3D Campus Globe"
    />
  );
};

export default CampusGlobeWebGL;
