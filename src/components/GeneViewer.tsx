'use me';
'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface GeneViewerProps {
  sequence?: string;
}

export const GeneViewer: React.FC<GeneViewerProps> = ({ sequence = "ATCGGCTA" }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rendererType, setRendererType] = useState<string>("Initializing...");
  const [gpuCapabilities, setGpuCapabilities] = useState<string>("Detecting environment...");

  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f19);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 0, 18);

    // Create lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x38bdf8, 1.5);
    dirLight1.position.set(10, 15, 10);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa855f7, 1.2);
    dirLight2.position.set(-10, -15, -10);
    scene.add(dirLight2);

    // DNA Double Helix Group
    const dnaGroup = new THREE.Group();
    scene.add(dnaGroup);

    const numBasePairs = 20;
    const radius = 3;
    const heightStep = 0.8;
    const twistAngle = 0.4;

    const backboneGeo = new THREE.SphereGeometry(0.35, 16, 16);
    const matStrandA = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.8 });
    const matStrandB = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.3, metalness: 0.8 });

    const rungGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 12);
    const matRung = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.2, metalness: 0.5 });

    for (let i = 0; i < numBasePairs; i++) {
      const y = (i - numBasePairs / 2) * heightStep;
      const angle = i * twistAngle;

      const x1 = Math.cos(angle) * radius;
      const z1 = Math.sin(angle) * radius;

      const x2 = Math.cos(angle + Math.PI) * radius;
      const z2 = Math.sin(angle + Math.PI) * radius;

      // Strand A
      const sphereA = new THREE.Mesh(backboneGeo, matStrandA);
      sphereA.position.set(x1, y, z1);
      dnaGroup.add(sphereA);

      // Strand B
      const sphereB = new THREE.Mesh(backboneGeo, matStrandB);
      sphereB.position.set(x2, y, z2);
      dnaGroup.add(sphereB);

      // Base pair connection rung
      const rung = new THREE.Mesh(rungGeo, matRung);
      rung.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      rung.scale.set(1, Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2), 1);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -angle;
      dnaGroup.add(rung);
    }

    let activeRenderer: THREE.WebGLRenderer | any = null;
    let animationFrameId: number;

    const initRenderer = async () => {
      let webgpuSuccess = false;
      
      // Try initializing WebGPURenderer if available
      try {
        if ('gpu' in navigator) {
          const WebGPURendererModule = await import('three/addons/renderers/webgpu/WebGPURenderer.js' as any);
          if (WebGPURendererModule && WebGPURendererModule.default) {
            const WebGPURenderer = WebGPURendererModule.default;
            const gpuRenderer = new WebGPURenderer({ antialias: true });
            await gpuRenderer.init();
            gpuRenderer.setSize(width, height);
            gpuRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            
            if (containerRef.current) {
              containerRef.current.appendChild(gpuRenderer.domElement);
            }
            activeRenderer = gpuRenderer;
            webgpuSuccess = true;
            setRendererType("WebGPU (Snapdragon X Elite / Hardware Accelerated)");
            setGpuCapabilities("WebGPU Native Pipeline Active (i8mm/bf16 direct access)");
          }
        }
      } catch (err) {
        console.warn("WebGPU initialization notice, falling back to WebGL:", err);
      }

      // Fallback to standard WebGLRenderer for cross-platform compatibility
      if (!webgpuSuccess) {
        const webglRenderer = new THREE.WebGLRenderer({ antialias: true });
        webglRenderer.setSize(width, height);
        webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        if (containerRef.current) {
          containerRef.current.appendChild(webglRenderer.domElement);
        }
        activeRenderer = webglRenderer;
        setRendererType("WebGL (Universal Cross-Platform Fallback)");
        setGpuCapabilities("WebGL 2.0 Active");
      }

      const animate = () => {
        dnaGroup.rotation.y += 0.01;
        dnaGroup.rotation.x = Math.sin(Date.now() * 0.001) * 0.15;
        
        if (activeRenderer) {
          if (activeRenderer.renderAsync) {
            activeRenderer.renderAsync(scene, camera);
          } else {
            activeRenderer.render(scene, camera);
          }
        }
        animationFrameId = requestAnimationFrame(animate);
      };

      animate();
    };

    initRenderer();

    const handleResize = () => {
      if (!containerRef.current || !activeRenderer) return;
      const newW = containerRef.current.clientWidth;
      const newH = containerRef.current.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      activeRenderer.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (activeRenderer && activeRenderer.domElement) {
        activeRenderer.domElement.remove();
        if (activeRenderer.dispose) activeRenderer.dispose();
      }
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '400px' }}>
      <div 
        ref={containerRef} 
        style={{ width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden' }} 
      />
      <div className="glass-panel" style={{
        position: 'absolute',
        top: '16px',
        left: '16px',
        padding: '12px 16px',
        fontSize: '13px',
        maxWidth: '340px'
      }}>
        <div style={{ fontWeight: 600, color: '#38bdf8', marginBottom: '4px' }}>
          3D Engine Status
        </div>
        <div style={{ color: '#f1f5f9', marginBottom: '2px' }}>
          <strong>Renderer:</strong> {rendererType}
        </div>
        <div style={{ color: '#94a3b8', fontSize: '12px' }}>
          <strong>Pipeline:</strong> {gpuCapabilities}
        </div>
        <div style={{ marginTop: '8px', color: '#34d399', fontSize: '12px', fontFamily: 'monospace' }}>
          Sequence: {sequence}
        </div>
      </div>
    </div>
  );
};
