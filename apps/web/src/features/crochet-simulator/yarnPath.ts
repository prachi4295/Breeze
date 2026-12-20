import * as THREE from 'three';
import { CORE_STITCH_DEFINITIONS, type StitchNode } from '@crochet-studio/shared';
import { hashSeed, seededRandom, type PlacedStitch } from './layout';

/**
 * Converts a stitch node's symbolic yarnPath (from packages/shared/src/crochet)
 * into world-space 3D control points for Catmull-Rom curve generation.
 * Adds deterministic seeded micro-variation so rows feel organically handmade.
 */

const LOCAL_SCALE = 0.19;

export function buildStitchControlPoints(
  node: StitchNode,
  placement: PlacedStitch,
  variationAmplitude = 0.018,
): THREE.Vector3[] {
  const def = CORE_STITCH_DEFINITIONS[node.yarnPathRef];
  const rand = seededRandom(hashSeed(node.id));
  const quat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(placement.rotationX, placement.rotationY, 0, 'YXZ'),
  );
  const origin = new THREE.Vector3(
    placement.position.x,
    placement.position.y,
    placement.position.z,
  );

  return def.yarnPath.map((wp) => {
    const jitterX = (rand() - 0.5) * variationAmplitude;
    const jitterY = (rand() - 0.5) * variationAmplitude;
    const jitterZ = (rand() - 0.5) * variationAmplitude;

    const local = new THREE.Vector3(
      wp.x * LOCAL_SCALE + jitterX,
      wp.y * LOCAL_SCALE + jitterY,
      wp.z * LOCAL_SCALE + jitterZ,
    );
    local.applyQuaternion(quat).add(origin);
    return local;
  });
}

/**
 * Returns local-space control points for an InstancedMesh template geometry.
 */
export function buildTemplateControlPoints(
  stitchType: StitchNode['type'],
): THREE.Vector3[] {
  const def = CORE_STITCH_DEFINITIONS[stitchType];
  return def.yarnPath.map(
    (wp) =>
      new THREE.Vector3(
        wp.x * LOCAL_SCALE,
        wp.y * LOCAL_SCALE,
        wp.z * LOCAL_SCALE,
      ),
  );
}
