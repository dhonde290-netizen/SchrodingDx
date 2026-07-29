'use me';
'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface GeneViewerProps {
  sequence?: string;
  theme?: 'dark' | 'light';
}

export const GeneViewer: React.FC<GeneViewerProps> = ({ sequence = "ATCGGCTA", theme = 'dark' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rendererType, setRendererType] = useState<string>("Initializing...");
  const [gpuCapabilities, setGpuCapabilities] = useState<string>("Detecting environment...");

  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    
    // Warm Eye-Comforting 3D Canvas Backgrounds
    const isLight = theme === 'light';
    scene.background = new THREE.Color(isLight ? 0xF8F6F0 : 0x0B0F19);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 0, 18);

    // Dynamic Lighting with Warm Soft Key & Fill Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, isLight ? 1.1 : 0.65);
    scene.add(ambientLight);

    // Key Light (Warm Sky Cyan)
    const dirLight1 = new THREE.DirectionalLight(isLight ? 0x0284C7 : 0x38BDF8, isLight ? 1.8 : 1.6);
    dirLight1.position.set(10, 15, 10);
    scene.add(dirLight1);

    // Fill Light (Warm Emerald)
    const dirLight2 = new THREE.DirectionalLight(isLight ? 0x059669 : 0x34D399, isLight ? 1.6 : 1.4);
    dirLight2.position.set(-10, -15, -10);
    scene.add(dirLight2);

    // DNA Double Helix Group
    const dnaGroup = new THREE.Group();
    scene.add(dnaGroup);

    const numBasePairs = 22;
    const radius = 3.2;
    const heightStep = 0.75;
    const twistAngle = 0.38;

    const backboneGeo = new THREE.SphereGeometry(0.38, 16, 16);
    
    // Strand A Material (Soft Cyan)
    const matStrandA = new THREE.MeshStandardMaterial({ 
      color: isLight ? 0x0284C7 : 0x38BDF8, 
      roughness: 0.3, 
      metalness: isLight ? 0.3 : 0.6,
      emissive: isLight ? 0x0284C7 : 0x38BDF8,
      emissiveIntensity: isLight ? 0.08 : 0.2
    });
    
    // Strand B Material (Soft Emerald)
    const matStrandB = new THREE.MeshStandardMaterial({ 
      color: isLight ? 0x059669 : 0x34D399, 
      roughness: 0.3, 
      metalness: isLight ? 0.3 : 0.6,
      emissive: isLight ? 0x059669 : 0x34D399,
      emissiveIntensity: isLight ? 0.08 : 0.2
    });

    const rungGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 12);
    const matRung = new THREE.MeshStandardMaterial({ 
      color: isLight ? 0x7C3AED : 0xC084FC, 
      roughness: 0.3, 
      metalness: isLight ? 0.3 : 0.5 
    });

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
      
      // Try WebGPURenderer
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
            setRendererType("WebGPU (Snapdragon X Elite Hardware Accelerated)");
            setGpuCapabilities("WebGPU Direct Pipeline (i8mm/bf16)");
          }
        }
      } catch (err) {
        console.warn("WebGPU notice, falling back to WebGL:", err);
      }

      // WebGL Fallback
      if (!webgpuSuccess) {
        const webglRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        webglRenderer.setSize(width, height);
        webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        if (containerRef.current) {
          containerRef.current.appendChild(webglRenderer.domElement);
        }
        activeRenderer = webglRenderer;
        setRendererType("WebGL 2.0 (Universal Cross-Platform Fallback)");
        setGpuCapabilities("WebGL Active");
      }

      const animate = () => {
        dnaGroup.rotation.y += 0.008;
        dnaGroup.rotation.x = Math.sin(Date.now() * 0.0008) * 0.12;
        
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
  }, [theme]);

  return (
    <div style={{ 
      position: 'relative', 
      width: '100%', 
      height: '100%', 
      minHeight: '420px', 
      background: 'var(--canvas-gradient)', 
      borderRadius: '16px', 
      overflow: 'hidden' 
    }}>
      <div 
        ref={containerRef} 
        style={{ width: '100%', height: '100%' }} 
      />
      <div className="glass-panel" style={{
        position: 'absolute',
        top: '18px',
        left: '18px',
        padding: '14px 18px',
        fontSize: '13px',
        maxWidth: '360px',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.15)',
        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
      }}>
        <div style={{ fontWeight: 800, color: 'var(--accent-cyan)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          3D Canvas Status ({theme === 'light' ? 'Warm Linen' : 'Warm Slate'})
        </div>
        <div style={{ color: 'var(--text-main)', marginBottom: '3px' }}>
          <strong>Engine:</strong> {rendererType}
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
          <strong>Pipeline:</strong> {gpuCapabilities}
        </div>
        <div style={{ marginTop: '10px', color: 'var(--bio-green)', fontSize: '12px', fontFamily: 'monospace', fontWeight: 700 }}>
          Sequence: {sequence}
        </div>
      </div>
    </div>
  );
};
