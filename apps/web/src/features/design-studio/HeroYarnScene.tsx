import * as React from 'react';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';

/**
 * PLACEHOLDER HERO VISUAL — Coiled yarn ball built procedurally with
 * TubeGeometry along CatmullRomCurve3.
 * Prompt 4 replaces this placeholder with the real procedural crochet engine.
 * No physics engine is used.
 */

function createCoilCurve(
  radius: number,
  turns: number,
  phaseOffset: number,
  tiltX: number,
  tiltZ: number,
): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = [];
  const samples = 120;
  const euler = new THREE.Euler(tiltX, 0, tiltZ);

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const phi = t * Math.PI * 2 * turns + phaseOffset;
    const theta = (t - 0.5) * Math.PI * 0.92;
    const r = radius + Math.sin(phi * 2.1) * 0.035;
    const vec = new THREE.Vector3(
      r * Math.cos(theta) * Math.cos(phi),
      r * Math.sin(theta),
      r * Math.cos(theta) * Math.sin(phi),
    );
    vec.applyEuler(euler);
    points.push(vec);
  }

  return new THREE.CatmullRomCurve3(points);
}

function CoiledYarnBall(): React.JSX.Element {
  const groupRef = useRef<THREE.Group>(null);

  const strands = useMemo(() => {
    const configs = [
      { radius: 0.98, turns: 4.5, phase: 0, tiltX: 0.35, tiltZ: 0.15, color: '#D99BA6', tube: 0.095 },
      { radius: 1.0, turns: 4.0, phase: 1.2, tiltX: -0.65, tiltZ: 0.5, color: '#EBC6CC', tube: 0.088 },
      { radius: 0.97, turns: 3.8, phase: 2.5, tiltX: 0.9, tiltZ: -0.75, color: '#DCD4EF', tube: 0.084 },
      { radius: 0.94, turns: 3.2, phase: 3.8, tiltX: -0.25, tiltZ: -1.1, color: '#C7D4C0', tube: 0.08 },
    ];

    return configs.map((cfg) => ({
      geometry: new THREE.TubeGeometry(
        createCoilCurve(cfg.radius, cfg.turns, cfg.phase, cfg.tiltX, cfg.tiltZ),
        160,
        cfg.tube,
        10,
        false,
      ),
      color: cfg.color,
    }));
  }, []);

  useEffect(() => {
    return () => {
      for (const strand of strands) {
        strand.geometry.dispose();
      }
    };
  }, [strands]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
      groupRef.current.rotation.x = Math.sin(Date.now() * 0.00025) * 0.08;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.15, 0]}>
      {/* Soft core sphere so gaps never look hollow */}
      <mesh>
        <sphereGeometry args={[0.88, 24, 24]} />
        <meshStandardMaterial color="#EBC6CC" roughness={0.95} />
      </mesh>
      {strands.map((strand, idx) => (
        <mesh key={idx} geometry={strand.geometry} castShadow receiveShadow>
          <meshStandardMaterial color={strand.color} roughness={0.86} metalness={0.02} />
        </mesh>
      ))}
    </group>
  );
}

export default function HeroYarnScene(): React.JSX.Element {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.6, 3.6], fov: 36 }}
      role="img"
      aria-label="Slowly rotating procedural 3D coiled yarn ball placeholder"
    >
      <color attach="background" args={['#F7EFE5']} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 4]} intensity={0.95} castShadow />
      <Environment preset="studio" />
      <CoiledYarnBall />
      <ContactShadows position={[0, -1.15, 0]} opacity={0.22} scale={6} blur={2.4} far={3} />
    </Canvas>
  );
}
