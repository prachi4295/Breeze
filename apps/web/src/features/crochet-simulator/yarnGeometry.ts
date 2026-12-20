import * as THREE from 'three';
import { buildStitchControlPoints, buildTemplateControlPoints } from './yarnPath';
import type { PlacedStitch } from './layout';
import type { StitchNode } from '@crochet-studio/shared';

/**
 * Procedural yarn geometry utilities using CatmullRomCurve3 + TubeGeometry.
 * Includes graceful LOD degradation above 2,000 stitches, per-vertex colour,
 * row-level merging, and explicit GPU disposal utilities.
 */

export interface YarnGeometryConfig {
  thickness?: number;
  tubularSegments?: number;
  radialSegments?: number;
}

export const HIGH_STITCH_THRESHOLD = 2000;

export function resolveLodConfig(
  totalStitches: number,
  override: YarnGeometryConfig = {},
): Required<YarnGeometryConfig> {
  const degraded = totalStitches > HIGH_STITCH_THRESHOLD;
  return {
    thickness: override.thickness ?? 0.042,
    tubularSegments: override.tubularSegments ?? (degraded ? 8 : 14),
    radialSegments: override.radialSegments ?? (degraded ? 5 : 7),
  };
}

function applyVertexColor(geometry: THREE.BufferGeometry, hexColor: string): THREE.BufferGeometry {
  const positionAttr = geometry.getAttribute('position');
  const count = positionAttr.count;
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color(hexColor);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function buildStitchTubeGeometry(
  node: StitchNode,
  placement: PlacedStitch,
  config: YarnGeometryConfig = {},
): THREE.TubeGeometry {
  const pts = buildStitchControlPoints(node, placement);
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const tubular = config.tubularSegments ?? 14;
  const radial = config.radialSegments ?? 7;
  const radius = config.thickness ?? 0.042;
  const geom = new THREE.TubeGeometry(curve, tubular, radius, radial, false);
  applyVertexColor(geom, node.colour);
  return geom;
}

export function buildTemplateTubeGeometry(
  stitchType: StitchNode['type'],
  config: YarnGeometryConfig = {},
): THREE.TubeGeometry {
  const pts = buildTemplateControlPoints(stitchType);
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  return new THREE.TubeGeometry(
    curve,
    config.tubularSegments ?? 14,
    config.thickness ?? 0.042,
    config.radialSegments ?? 7,
    false,
  );
}

/**
 * Merges multiple indexed BufferGeometries with matching attributes (position, normal, uv, color)
 * into a single non-indexed BufferGeometry so an entire row renders in one draw call.
 * Disposes source geometries after merging to avoid leaks.
 */
export function mergeRowGeometries(sources: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (sources.length === 0) {
    return new THREE.BufferGeometry();
  }

  const nonIndexed = sources.map((g) => (g.index ? g.toNonIndexed() : g));
  let totalVertices = 0;
  for (const g of nonIndexed) {
    totalVertices += g.getAttribute('position').count;
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);
  const colors = new Float32Array(totalVertices * 3);

  let vOffset = 0;
  for (const g of nonIndexed) {
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const norm = g.getAttribute('normal') as THREE.BufferAttribute;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const col = g.getAttribute('color') as THREE.BufferAttribute | undefined;

    positions.set(pos.array as Float32Array, vOffset * 3);
    normals.set(norm.array as Float32Array, vOffset * 3);
    uvs.set(uv.array as Float32Array, vOffset * 2);

    if (col) {
      colors.set(col.array as Float32Array, vOffset * 3);
    } else {
      for (let i = 0; i < pos.count * 3; i++) {
        colors[vOffset * 3 + i] = 1;
      }
    }
    vOffset += pos.count;
  }

  // Dispose temporary non-indexed buffers and original sources.
  for (let i = 0; i < sources.length; i++) {
    const orig = sources[i]!;
    const temp = nonIndexed[i]!;
    if (temp !== orig) temp.dispose();
    orig.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingSphere();
  return merged;
}

export function disposeGeometry(geometry: THREE.BufferGeometry | null | undefined): void {
  if (geometry) {
    geometry.dispose();
  }
}
