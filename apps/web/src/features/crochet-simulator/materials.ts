import * as THREE from 'three';

/**
 * Procedural yarn material with a subtle generated bump/roughness texture.
 * Zero external image dependencies.
 */

export interface YarnMaterialBundle {
  readonly material: THREE.MeshStandardMaterial;
  readonly bumpMap: THREE.CanvasTexture | null;
  readonly dispose: () => void;
}

function createYarnPlyTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Diagonal twisted yarn ply ridges.
  for (let i = -size; i < size * 2; i += 8) {
    const grad = ctx.createLinearGradient(i, 0, i + 8, 8);
    grad.addColorStop(0, '#5a5a5a');
    grad.addColorStop(0.5, '#d4d4d4');
    grad.addColorStop(1, '#5a5a5a');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  texture.needsUpdate = true;
  return texture;
}

export function createYarnMaterial(options: { useVertexColors?: boolean } = {}): YarnMaterialBundle {
  const bumpMap = createYarnPlyTexture();
  const material = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: options.useVertexColors ?? true,
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: bumpMap ?? undefined,
    bumpScale: bumpMap ? 0.015 : 0,
  });

  return {
    material,
    bumpMap,
    dispose: () => {
      bumpMap?.dispose();
      material.dispose();
    },
  };
}
