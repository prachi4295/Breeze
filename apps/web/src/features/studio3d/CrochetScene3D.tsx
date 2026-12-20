import * as React from 'react';
import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import type { StitchNode3D } from './proceduralLayout';

interface CrochetScene3DProps {
  nodes: readonly StitchNode3D[];
  activeStep: number;
  selectedId: string | null;
  onSelect: (node: StitchNode3D) => void;
  yarnColor: string;
  reduceMotion: boolean;
  showHookProp: boolean;
}

function YarnStitchMesh({
  node,
  isCurrent,
  isSelected,
  colorHex,
  onSelect,
}: {
  node: StitchNode3D;
  isCurrent: boolean;
  isSelected: boolean;
  colorHex: string;
  onSelect: (node: StitchNode3D) => void;
}): React.JSX.Element {
  const effectiveColor = isSelected ? '#343239' : isCurrent ? '#EBC6CC' : colorHex;

  return (
    <group
      position={node.position}
      rotation={[0, node.rotationY, 0]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(node);
      }}
    >
      {/* Procedural twisted yarn loop (torus) — no physics engine */}
      <mesh castShadow receiveShadow scale={[1, 0.72 + node.height, 0.78]}>
        <torusGeometry args={[node.radius, 0.048, 12, 20]} />
        <meshStandardMaterial
          color={effectiveColor}
          roughness={0.85}
          metalness={0.02}
        />
      </mesh>
      {/* Secondary crossover loop for stitch volume */}
      <mesh
        position={[0, node.height * 0.25, 0.02]}
        rotation={[Math.PI / 2, 0.3, 0]}
        castShadow
      >
        <torusGeometry args={[node.radius * 0.62, 0.032, 8, 16]} />
        <meshStandardMaterial
          color={isCurrent ? '#DCD4EF' : effectiveColor}
          roughness={0.9}
          metalness={0.0}
        />
      </mesh>
    </group>
  );
}

function ProceduralCrochetHook({ target }: { target: [number, number, number] }): React.JSX.Element {
  return (
    <group position={[target[0] + 0.32, target[1] + 0.42, target[2] + 0.16]} rotation={[0.25, 0.15, 0.68]}>
      {/* Handle */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.055, 1.3, 16]} />
        <meshStandardMaterial color="#DCD4EF" roughness={0.45} metalness={0.05} />
      </mesh>
      {/* Shaft */}
      <mesh position={[0, -0.35, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.035, 0.65, 16]} />
        <meshStandardMaterial color="#B5B2BE" roughness={0.25} metalness={0.75} />
      </mesh>
      {/* Hook tip */}
      <mesh position={[0.02, -0.7, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <torusGeometry args={[0.032, 0.012, 8, 14, Math.PI * 1.25]} />
        <meshStandardMaterial color="#B5B2BE" roughness={0.25} metalness={0.75} />
      </mesh>
    </group>
  );
}

export function CrochetScene3D({
  nodes,
  activeStep,
  selectedId,
  onSelect,
  yarnColor,
  reduceMotion,
  showHookProp,
}: CrochetScene3DProps): React.JSX.Element {
  const visibleNodes = useMemo(
    () => nodes.slice(0, Math.max(1, activeStep)),
    [nodes, activeStep],
  );
  const currentNode = visibleNodes[visibleNodes.length - 1];

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 3.2, 4.4], fov: 38 }}
      role="img"
      aria-label={`Interactive 3D crochet preview showing ${visibleNodes.length} of ${nodes.length} stitches`}
    >
      <color attach="background" args={['#F7EFE5']} />
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[4, 6, 4]}
        intensity={0.95}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <Environment preset="apartment" />

      <group position={[0, 0.05, 0]}>
        {visibleNodes.map((node, index) => (
          <YarnStitchMesh
            key={node.id}
            node={node}
            isCurrent={index === visibleNodes.length - 1}
            isSelected={node.id === selectedId}
            colorHex={yarnColor}
            onSelect={onSelect}
          />
        ))}
        {showHookProp && currentNode && (
          <ProceduralCrochetHook target={currentNode.position} />
        )}
      </group>

      <ContactShadows
        position={[0, -0.05, 0]}
        opacity={0.25}
        scale={8}
        blur={2.4}
        far={4}
      />
      <OrbitControls
        enablePan
        enableZoom
        autoRotate={!reduceMotion}
        autoRotateSpeed={0.35}
        maxPolarAngle={Math.PI * 0.49}
      />
    </Canvas>
  );
}
