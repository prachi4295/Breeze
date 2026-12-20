import type { CrochetGraph, StitchNode } from '@crochet-studio/shared';

/**
 * Pure topology-to-3D layout module.
 * Reads CrochetGraph strictly without mutating it.
 * NO Three.js scene/React dependencies — safe to unit-test in Node.
 */

export interface Vec3Tuple {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface PlacedStitch {
  readonly nodeId: string;
  readonly rowIndex: number;
  readonly position: Vec3Tuple;
  /** Y-axis rotation in radians so the stitch faces outward / forward naturally. */
  readonly rotationY: number;
  /** Tilt around local X axis (used on spheres so stitches conform to surface curvature). */
  readonly rotationX: number;
}

export interface FabricLayout3D {
  readonly placements: Readonly<Record<string, PlacedStitch>>;
  readonly boundingRadius: number;
  readonly center: Vec3Tuple;
  readonly totalStitches: number;
}

const SCALE = 0.22; // Convert yarn-diameter units to scene world units.

/**
 * Deterministic PRNG (Mulberry32) seeded from a string hash.
 * Ensures reproducible slight per-stitch variation across renders.
 */
export function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function placeFlatNode(node: StitchNode, rowWidth: number): PlacedStitch {
  return {
    nodeId: node.id,
    rowIndex: node.rowOrRoundIndex,
    position: {
      x: node.positionHint.x * SCALE - rowWidth * 0.5,
      y: node.positionHint.y * SCALE,
      z: node.positionHint.z * SCALE + (node.rowOrRoundIndex % 2 === 0 ? 0.012 : -0.012),
    },
    rotationY: node.rowOrRoundIndex % 2 === 1 ? Math.PI : 0,
    rotationX: 0,
  };
}

function placeRoundNode(
  node: StitchNode,
  rowIndex: number,
  totalRows: number,
  stitchIndex: number,
  roundStitchCount: number,
  profileKind: 'cylinder' | 'sphere' | 'cone' | 'ring',
): PlacedStitch {
  const t = stitchIndex / Math.max(1, roundStitchCount);
  const angle = t * Math.PI * 2;
  const v = totalRows <= 1 ? 0.5 : rowIndex / (totalRows - 1);

  let radius: number;
  let y: number;
  let tiltX = 0;

  if (profileKind === 'sphere') {
    const phi = (v - 0.5) * Math.PI * 0.88; // Avoid degenerate poles
    const sphereR = Math.max(0.9, (roundStitchCount * 0.24) / Math.PI) * 0.92;
    const baseR = 1.45;
    const rUse = (baseR * Math.cos(phi) + sphereR * 0.35) * 0.82;
    radius = Math.max(0.28, rUse);
    y = Math.sin(phi) * baseR * 0.88;
    tiltX = -phi * 0.55;
  } else if (profileKind === 'cone') {
    radius = Math.max(0.32, 0.35 + v * 1.45);
    y = v * totalRows * 0.34;
    tiltX = -0.18;
  } else if (profileKind === 'cylinder') {
    radius = Math.max(0.55, (roundStitchCount * 0.36) / (Math.PI * 2));
    y = rowIndex * 0.36;
  } else {
    // Flat expanding ring
    radius = 0.25 + rowIndex * 0.36;
    y = rowIndex * 0.04;
  }

  return {
    nodeId: node.id,
    rowIndex,
    position: {
      x: Math.cos(angle) * radius,
      y,
      z: Math.sin(angle) * radius,
    },
    rotationY: -angle + Math.PI / 2,
    rotationX: tiltX,
  };
}

/**
 * Pure function: converts logical CrochetGraph topology into 3D stitch placements.
 */
export function computeFabricLayout3D(graph: CrochetGraph): FabricLayout3D {
  const placements: Record<string, PlacedStitch> = {};
  const totalRows = graph.rows.length;

  // Determine flat width for centering.
  let maxX = 0;
  if (graph.mode === 'flat') {
    for (const node of Object.values(graph.nodes)) {
      if (node.positionHint.x * SCALE > maxX) {
        maxX = node.positionHint.x * SCALE;
      }
    }
  }

  const profileKind =
    graph.targetShape?.kind ?? (graph.mode === 'joined_round' ? 'cylinder' : 'ring');

  for (const row of graph.rows) {
    const count = row.stitchIds.length;
    for (let i = 0; i < count; i++) {
      const id = row.stitchIds[i]!;
      const node = graph.nodes[id];
      if (!node) continue;

      placements[id] =
        graph.mode === 'flat'
          ? placeFlatNode(node, maxX)
          : placeRoundNode(node, row.index, totalRows, i, count, profileKind);
    }
  }

  // Compute bounding box center and radius.
  const values = Object.values(placements);
  if (values.length === 0) {
    return {
      placements,
      boundingRadius: 1,
      center: { x: 0, y: 0, z: 0 },
      totalStitches: 0,
    };
  }

  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  for (const p of values) {
    sumX += p.position.x;
    sumY += p.position.y;
    sumZ += p.position.z;
  }
  const center: Vec3Tuple = {
    x: sumX / values.length,
    y: sumY / values.length,
    z: sumZ / values.length,
  };

  let maxDistSq = 0;
  for (const p of values) {
    const dx = p.position.x - center.x;
    const dy = p.position.y - center.y;
    const dz = p.position.z - center.z;
    const dSq = dx * dx + dy * dy + dz * dz;
    if (dSq > maxDistSq) maxDistSq = dSq;
  }

  return {
    placements,
    center,
    boundingRadius: Math.max(0.6, Math.sqrt(maxDistSq) + 0.4),
    totalStitches: values.length,
  };
}
