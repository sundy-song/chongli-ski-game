import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

interface CinematicPostFXProps {
  bloomStrength?: number;
  bloomThreshold?: number;
  bloomRadius?: number;
  enabled?: boolean;
}

/**
 * Lightweight Three.js EffectComposer HDR Bloom + ACES OutputPass.
 * Keeps snow highlights clean (threshold >= 0.88) while lighting sun, aurora, lamps & ice sparks.
 */
export const CinematicPostFX: React.FC<CinematicPostFXProps> = ({
  bloomStrength = 0.32,
  bloomThreshold = 0.9,
  bloomRadius = 0.45,
  enabled = true,
}) => {
  const { gl, scene, camera, size } = useThree();
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);

  const composerBundle = useMemo(() => {
    if (!enabled) return null;
    try {
      const target = new THREE.WebGLRenderTarget(
        Math.max(1, size.width),
        Math.max(1, size.height),
        {
          type: THREE.HalfFloatType,
          samples: 0,
        }
      );
      const comp = new EffectComposer(gl, target);
      comp.setPixelRatio(Math.min(gl.getPixelRatio(), 1.75));
      comp.setSize(size.width, size.height);

      const renderPass = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
        bloomStrength,
        bloomRadius,
        bloomThreshold
      );
      bloomPassRef.current = bloomPass;
      const outputPass = new OutputPass();

      comp.addPass(renderPass);
      comp.addPass(bloomPass);
      comp.addPass(outputPass);
      return { comp, target };
    } catch {
      return null;
    }
    // Only recreate composer on mount or gl/scene/camera change; size & params update dynamically below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, enabled]);

  useEffect(() => {
    if (!composerBundle) return;
    composerBundle.comp.setPixelRatio(Math.min(gl.getPixelRatio(), 1.75));
    composerBundle.comp.setSize(size.width, size.height);
  }, [composerBundle, gl, size.width, size.height]);

  useEffect(() => {
    if (!bloomPassRef.current) return;
    bloomPassRef.current.strength = bloomStrength;
    bloomPassRef.current.radius = bloomRadius;
    bloomPassRef.current.threshold = bloomThreshold;
  }, [bloomStrength, bloomRadius, bloomThreshold]);

  useEffect(() => {
    return () => {
      composerBundle?.comp.dispose();
      composerBundle?.target.dispose();
    };
  }, [composerBundle]);

  useFrame(() => {
    if (composerBundle) {
      composerBundle.comp.render();
    }
  }, enabled ? 1 : 0);

  return null;
};
