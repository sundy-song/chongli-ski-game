import * as THREE from 'three';

let cachedCircleTex: THREE.CanvasTexture | null = null;

/**
 * Generates a soft radial Gaussian sprite texture so THREE.Points particles
 * render as smooth snow/mist discs instead of hard square quads.
 */
export function getSoftParticleTexture(): THREE.CanvasTexture {
  if (cachedCircleTex) return cachedCircleTex;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    0,
    size * 0.5,
    size * 0.5,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.72, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedCircleTex = tex;
  return tex;
}
