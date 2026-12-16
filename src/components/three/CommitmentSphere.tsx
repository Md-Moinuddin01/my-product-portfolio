import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Pause, Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

export function CommitmentSphere() {
  const mountRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [paused, setPaused] = useState(Boolean(prefersReduced));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 6.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Central intelligence sphere wireframe + glowing inner core
    const coreGeo = new THREE.IcosahedronGeometry(1.18, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x151515,
      emissive: 0xffd600,
      emissiveIntensity: 0.14,
      roughness: 0.35,
      metalness: 0.75,
      wireframe: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    const innerCoreGeo = new THREE.SphereGeometry(0.74, 32, 32);
    const innerCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffd600,
      transparent: true,
      opacity: 0.16,
    });
    rootGroup.add(new THREE.Mesh(innerCoreGeo, innerCoreMat));

    // Orbital rings
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.012, 12, 96),
      new THREE.MeshBasicMaterial({ color: 0xffd600, transparent: true, opacity: 0.45 }),
    );
    ring1.rotation.x = Math.PI * 0.35;
    ring1.rotation.y = Math.PI * 0.15;
    rootGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.008, 12, 96),
      new THREE.MeshBasicMaterial({ color: 0xf5f5f5, transparent: true, opacity: 0.2 }),
    );
    ring2.rotation.x = -Math.PI * 0.28;
    ring2.rotation.z = Math.PI * 0.22;
    rootGroup.add(ring2);

    // Interconnected nodes (conversations, people, commitments)
    const nodePositions = [
      new THREE.Vector3(-1.85, 0.9, 0.55),
      new THREE.Vector3(1.9, 0.75, -0.4),
      new THREE.Vector3(-1.55, -1.1, 0.8),
      new THREE.Vector3(1.65, -0.95, 0.65),
      new THREE.Vector3(0.15, 1.95, -0.35),
      new THREE.Vector3(-0.3, -1.85, -0.5),
      new THREE.Vector3(0.95, 0.25, 1.75),
      new THREE.Vector3(-0.95, 0.15, -1.65),
    ];

    const nodeColors = [0xffd600, 0x22c55e, 0xf5f5f5, 0xffd600, 0xf59e0b, 0xf5f5f5, 0xffd600, 0x22c55e];
    const nodes: THREE.Mesh[] = [];
    const lineMeshes: THREE.Line[] = [];

    nodePositions.forEach((pos, idx) => {
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(idx % 3 === 0 ? 0.11 : 0.08, 16, 16),
        new THREE.MeshBasicMaterial({ color: nodeColors[idx] }),
      );
      node.position.copy(pos);
      rootGroup.add(node);
      nodes.push(node);

      // Connect each node to central sphere & neighbor
      const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), pos]);
      const lineMat = new THREE.LineBasicMaterial({
        color: idx % 2 === 0 ? 0xffd600 : 0xa1a1aa,
        transparent: true,
        opacity: idx % 2 === 0 ? 0.42 : 0.22,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      rootGroup.add(line);
      lineMeshes.push(line);

      if (idx > 0) {
        const peerGeo = new THREE.BufferGeometry().setFromPoints([nodePositions[idx - 1], pos]);
        const peerLine = new THREE.Line(
          peerGeo,
          new THREE.LineBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.35 }),
        );
        rootGroup.add(peerLine);
      }
    });

    // Subtle ambient particles
    const particleCount = 140;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.4 + Math.random() * 1.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xffd600, size: 0.025, transparent: true, opacity: 0.45 }),
    );
    rootGroup.add(particles);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambient);
    const pointYellow = new THREE.PointLight(0xffd600, 3.2, 12);
    pointYellow.position.set(2.8, 2.2, 3.2);
    scene.add(pointYellow);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.35;
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let elapsed = 0;
    let last = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) {
        elapsed += dt;
        coreMesh.rotation.y += dt * 0.22;
        coreMesh.rotation.x += dt * 0.08;
        ring1.rotation.z += dt * 0.24;
        ring2.rotation.z -= dt * 0.16;
        particles.rotation.y -= dt * 0.06;

        nodes.forEach((n, idx) => {
          const base = nodePositions[idx];
          n.position.y = base.y + Math.sin(elapsed * 1.4 + idx) * 0.06;
        });
      }
      rootGroup.rotation.y += (pointerX - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (pointerY - rootGroup.rotation.x) * 0.05;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [paused]);

  return (
    <div className="relative h-[400px] sm:h-[460px] w-full rounded-2xl border border-[#292929] bg-[#0B0B0B]/90 overflow-hidden shadow-[0_24px_60px_-20px_rgba(0,0,0,0.95)]">
      {/* Subtle radial yellow glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(255,214,0,0.14),transparent_62%)]"
      />

      {/* Three.js canvas mount */}
      <div ref={mountRef} className="h-full w-full" aria-hidden="true" />

      {/* Floating semantic commitment nodes overlay */}
      <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="rounded-xl border border-[#292929] bg-[#121212]/90 backdrop-blur-md px-3 py-2 shadow-lg max-w-[215px]">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#FFD600]">Original · Hinglish</p>
            <p className="mt-0.5 text-xs text-[#F5F5F5]">"Frontend mera hai, Friday tak ready kar dunga."</p>
          </div>
          <div className="rounded-xl border border-[#22C55E]/35 bg-[#121814]/90 backdrop-blur-md px-3 py-2 shadow-lg">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#22C55E]">State · Active</p>
            <p className="mt-0.5 text-xs font-medium text-[#F5F5F5]">Owner: Priya · Due: Friday</p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#181510]/90 backdrop-blur-md px-3 py-2 shadow-lg max-w-[235px]">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#F59E0B]">Drift Detected</p>
            <p className="mt-0.5 text-xs text-[#F5F5F5]">"Actually Thursday ko basic version bhejunga."</p>
            <p className="mt-1 font-mono text-[10px] text-[#A1A1AA]">Friday → Thursday (Deliverable Split)</p>
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play 3D sphere animation' : 'Pause 3D sphere animation'}
            className="pointer-events-auto inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#292929] bg-[#141414]/90 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
          >
            {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{paused ? 'Play' : 'Pause'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
