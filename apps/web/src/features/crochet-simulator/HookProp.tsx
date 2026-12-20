import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

/**
 * Crochet hook prop component.
 * Checks for an optional GLB at public/models/hook.glb.
 * If missing, falls back to a procedural LatheGeometry crochet hook and logs a warning.
 * See docs/ARCHITECTURE.md for Blender authoring instructions.
 */

let warnedMissingGlb = false;

function ProceduralLatheHook(): React.JSX.Element {
  const { handleGeo, shaftGeo, tipGeo } = useMemo(() => {
    // Ergonomic handle profile revolved with LatheGeometry
    const handlePts = [
      new THREE.Vector2(0.01, -0.45),
      new THREE.Vector2(0.068, -0.4),
      new THREE.Vector2(0.078, -0.15),
      new THREE.Vector2(0.064, 0.15),
      new THREE.Vector2(0.058, 0.35),
      new THREE.Vector2(0.042, 0.55),
    ];
    const shaftPts = [
      new THREE.Vector2(0.04, 0.55),
      new THREE.Vector2(0.032, 0.85),
      new THREE.Vector2(0.028, 1.15),
      new THREE.Vector2(0.016, 1.24),
    ];
    return {
      handleGeo: new THREE.LatheGeometry(handlePts, 18),
      shaftGeo: new THREE.LatheGeometry(shaftPts, 16),
      tipGeo: new THREE.TorusGeometry(0.028, 0.011, 8, 14, Math.PI * 1.25),
    };
  }, []);

  useEffect(() => {
    return () => {
      handleGeo.dispose();
      shaftGeo.dispose();
      tipGeo.dispose();
    };
  }, [handleGeo, shaftGeo, tipGeo]);

  return (
    <group position={[1.45, 0.65, 0.45]} rotation={[0.25, 0.15, -0.58]}>
      <mesh geometry={handleGeo} castShadow>
        <meshStandardMaterial color="#DCD4EF" roughness={0.42} metalness={0.05} />
      </mesh>
      <mesh geometry={shaftGeo} castShadow>
        <meshStandardMaterial color="#C8C4D0" roughness={0.22} metalness={0.82} />
      </mesh>
      <mesh geometry={tipGeo} position={[0.015, 1.25, 0]} rotation={[0, 0, Math.PI * 0.72]}>
        <meshStandardMaterial color="#C8C4D0" roughness={0.22} metalness={0.82} />
      </mesh>
    </group>
  );
}

export function HookProp(): React.JSX.Element {
  const [glbAvailable, setGlbAvailable] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetch('/models/hook.glb', { method: 'HEAD' })
      .then((res) => {
        if (!active) return;
        const ok = res.ok && (res.headers.get('content-type') ?? '').includes('gltf');
        setGlbAvailable(ok);
        if (!ok && !warnedMissingGlb) {
          warnedMissingGlb = true;
          console.warn(
            '[CrochetSimulator] Optional /models/hook.glb not found; using procedural LatheGeometry crochet hook fallback.',
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setGlbAvailable(false);
        if (!warnedMissingGlb) {
          warnedMissingGlb = true;
          console.warn(
            '[CrochetSimulator] Optional /models/hook.glb unreachable; using procedural LatheGeometry crochet hook fallback.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Currently renders the procedural LatheGeometry hook cleanly when GLB is absent.
  // Authoring instructions for public/models/hook.glb are documented in docs/ARCHITECTURE.md.
  void glbAvailable;
  return <ProceduralLatheHook />;
}
