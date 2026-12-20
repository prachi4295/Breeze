import * as React from 'react';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, Stats } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { computeFabricLayout3D } from './layout';
import { RowMeshCache } from './instancing';
import { createYarnMaterial } from './materials';
import { resolveLodConfig } from './yarnGeometry';
import { HookProp } from './HookProp';
import {
  selectGraph,
  selectHoveredStitchId,
  selectSelectedStitchId,
  selectShowHook,
  selectShowStats,
  selectYarnThickness,
  useSimulatorStore,
} from './simulatorStore';

function CameraRig({
  target,
  radius,
  resetNonce,
}: {
  target: THREE.Vector3;
  radius: number;
  resetNonce: number;
}): React.JSX.Element {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    const dist = Math.max(2.6, radius * 2.1);
    camera.position.set(target.x, target.y + dist * 0.35, target.z + dist);
    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    }
  }, [camera, target, radius, resetNonce]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      enablePan
      enableZoom
      enableRotate
      maxPolarAngle={Math.PI * 0.85}
    />
  );
}

function RowMergedFabric(): React.JSX.Element {
  const graph = useSimulatorStore(selectGraph);
  const thickness = useSimulatorStore(selectYarnThickness);
  const selectedId = useSimulatorStore(selectSelectedStitchId);
  const hoveredId = useSimulatorStore(selectHoveredStitchId);
  const selectStitch = useSimulatorStore((s) => s.selectStitch);
  const setHoveredStitch = useSimulatorStore((s) => s.setHoveredStitch);

  const layout = useMemo(() => computeFabricLayout3D(graph), [graph]);
  const lodConfig = useMemo(
    () => resolveLodConfig(layout.totalStitches, { thickness }),
    [layout.totalStitches, thickness],
  );

  const materialBundle = useMemo(() => createYarnMaterial({ useVertexColors: true }), []);
  const cache = useMemo(() => new RowMeshCache(), []);

  const syncResult = useMemo(
    () => cache.sync(graph, layout, lodConfig),
    [cache, graph, layout, lodConfig],
  );

  useEffect(() => {
    return () => {
      cache.disposeAll();
      materialBundle.dispose();
    };
  }, [cache, materialBundle]);

  const selectedPlacement = selectedId ? layout.placements[selectedId] : null;
  const hoveredPlacement = hoveredId && hoveredId !== selectedId ? layout.placements[hoveredId] : null;
  const focusTarget = useMemo(() => {
    if (selectedPlacement) {
      return new THREE.Vector3(
        selectedPlacement.position.x,
        selectedPlacement.position.y,
        selectedPlacement.position.z,
      );
    }
    return new THREE.Vector3(layout.center.x, layout.center.y, layout.center.z);
  }, [selectedPlacement, layout.center]);

  const resetNonce = useSimulatorStore((s) => s.cameraResetNonce);
  const showHook = useSimulatorStore(selectShowHook);

  return (
    <>
      <CameraRig
        target={focusTarget}
        radius={selectedPlacement ? 1.1 : layout.boundingRadius}
        resetNonce={resetNonce}
      />

      <group>
        {syncResult.entries.map((entry) => (
          <mesh
            key={`row-${entry.rowIndex}`}
            geometry={entry.geometry}
            material={materialBundle.material}
            castShadow
            receiveShadow
            onPointerMove={(event) => {
              event.stopPropagation();
              const pt = event.point;
              const row = graph.rows.find((r) => r.index === entry.rowIndex);
              if (!row) return;
              let bestId: string | null = null;
              let bestDist = Infinity;
              for (const id of row.stitchIds) {
                const p = layout.placements[id];
                if (!p) continue;
                const d =
                  (p.position.x - pt.x) ** 2 +
                  (p.position.y - pt.y) ** 2 +
                  (p.position.z - pt.z) ** 2;
                if (d < bestDist) {
                  bestDist = d;
                  bestId = id;
                }
              }
              setHoveredStitch(bestId);
            }}
            onPointerOut={() => setHoveredStitch(null)}
            onClick={(event) => {
              event.stopPropagation();
              // Find closest stitch in clicked row for lightweight selection
              const pt = event.point;
              const row = graph.rows.find((r) => r.index === entry.rowIndex);
              if (!row) return;
              let bestId: string | null = null;
              let bestDist = Infinity;
              for (const id of row.stitchIds) {
                const p = layout.placements[id];
                if (!p) continue;
                const d =
                  (p.position.x - pt.x) ** 2 +
                  (p.position.y - pt.y) ** 2 +
                  (p.position.z - pt.z) ** 2;
                if (d < bestDist) {
                  bestDist = d;
                  bestId = id;
                }
              }
              if (bestId) selectStitch(bestId);
            }}
          />
        ))}
      </group>

      {hoveredPlacement && (
        <mesh
          position={[
            hoveredPlacement.position.x,
            hoveredPlacement.position.y,
            hoveredPlacement.position.z,
          ]}
        >
          <sphereGeometry args={[0.095, 12, 12]} />
          <meshStandardMaterial color="#D99BA6" wireframe transparent opacity={0.85} />
        </mesh>
      )}

      {selectedPlacement && (
        <mesh
          position={[
            selectedPlacement.position.x,
            selectedPlacement.position.y,
            selectedPlacement.position.z,
          ]}
        >
          <sphereGeometry args={[0.11, 14, 14]} />
          <meshStandardMaterial color="#343239" wireframe />
        </mesh>
      )}

      {showHook && <HookProp />}

      <ContactShadows
        position={[0, layout.center.y - layout.boundingRadius * 0.72, 0]}
        opacity={0.2}
        scale={10}
        blur={2.5}
        far={6}
      />
    </>
  );
}

export function CrochetSimulatorScene(): React.JSX.Element {
  const showStats = useSimulatorStore(selectShowStats);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 1.4, 4.8], fov: 38 }}
      role="img"
      aria-label="Procedural 3D crochet simulator built from pure topology graph"
    >
      <color attach="background" args={['#F7EFE5']} />
      <ambientLight intensity={0.62} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={0.95}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} color="#DCD4EF" />
      <Environment preset="studio" />
      <RowMergedFabric />
      {import.meta.env.DEV && showStats && <Stats className="!absolute !left-2 !top-2" />}
    </Canvas>
  );
}
