import { describe, expect, it, vi } from 'vitest';
import {
  addRow,
  buildFromShapeProfile,
  changeColour,
  startChain,
} from '@crochet-studio/shared';
import { computeFabricLayout3D } from './layout';
import { groupForInstancing, RowMeshCache } from './instancing';
import {
  buildStitchTubeGeometry,
  HIGH_STITCH_THRESHOLD,
  mergeRowGeometries,
  resolveLodConfig,
} from './yarnGeometry';

describe('crochet-simulator layout, geometry, and caching utilities', () => {
  it('lays out a 20x10 flat swatch deterministically', () => {
    let g = startChain(20, '#C7D4C0');
    for (let r = 0; r < 9; r++) {
      g = addRow(g, 'single_crochet', { colour: '#D99BA6' });
    }
    const layout = computeFabricLayout3D(g);
    expect(layout.totalStitches).toBe(Object.keys(g.nodes).length);
    expect(layout.boundingRadius).toBeGreaterThan(1);
  });

  it('wraps a sphere profile onto a 3D spherical volume', () => {
    const sphere = buildFromShapeProfile(
      { kind: 'sphere', stitchesPerRound: [6, 12, 18, 24, 24, 24, 18, 12, 6] },
      { mode: 'spiral', stitchType: 'single_crochet' },
    );
    const layout = computeFabricLayout3D(sphere);
    // 144 total output loops across 126 stitch nodes (18 increase nodes each produce 2 loops)
    expect(layout.totalStitches).toBe(Object.keys(sphere.nodes).length);
    expect(layout.totalStitches).toBe(126);
    const ys = Object.values(layout.placements).map((p) => p.position.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1);
  });

  it('builds TubeGeometry with UVs and per-vertex colours and degrades LOD above threshold', () => {
    const g = startChain(4, '#D99BA6');
    const layout = computeFabricLayout3D(g);
    const id = g.rows[0]!.stitchIds[0]!;
    const geo = buildStitchTubeGeometry(g.nodes[id]!, layout.placements[id]!, {
      tubularSegments: 10,
      radialSegments: 6,
    });

    expect(geo.getAttribute('position').count).toBeGreaterThan(0);
    expect(geo.getAttribute('uv').count).toBe(geo.getAttribute('position').count);
    expect(geo.getAttribute('color').count).toBe(geo.getAttribute('position').count);
    geo.dispose();

    const normalLod = resolveLodConfig(500);
    const highLod = resolveLodConfig(HIGH_STITCH_THRESHOLD + 100);
    expect(highLod.radialSegments).toBeLessThan(normalLod.radialSegments);
    expect(highLod.tubularSegments).toBeLessThan(normalLod.tubularSegments);
  });

  it('merges row geometries and disposes source geometries', () => {
    const g = startChain(2, '#D99BA6');
    const layout = computeFabricLayout3D(g);
    const g0 = buildStitchTubeGeometry(
      g.nodes[g.rows[0]!.stitchIds[0]!]!,
      layout.placements[g.rows[0]!.stitchIds[0]!]!,
    );
    const g1 = buildStitchTubeGeometry(
      g.nodes[g.rows[0]!.stitchIds[1]!]!,
      layout.placements[g.rows[0]!.stitchIds[1]!]!,
    );
    const spy0 = vi.spyOn(g0, 'dispose');
    const spy1 = vi.spyOn(g1, 'dispose');

    const expectedVerts =
      (g0.index ? g0.index.count : g0.getAttribute('position').count) +
      (g1.index ? g1.index.count : g1.getAttribute('position').count);

    const merged = mergeRowGeometries([g0, g1]);
    expect(merged.getAttribute('position').count).toBe(expectedVerts);
    expect(spy0).toHaveBeenCalledTimes(1);
    expect(spy1).toHaveBeenCalledTimes(1);
    merged.dispose();
  });

  it('RowMeshCache rebuilds ONLY changed rows and disposes on cleanup', () => {
    const g0 = addRow(startChain(4, '#D99BA6'), 'single_crochet', { colour: '#EBC6CC' });
    const l0 = computeFabricLayout3D(g0);
    const cache = new RowMeshCache();

    const first = cache.sync(g0, l0, { tubularSegments: 8, radialSegments: 6 });
    expect(first.rebuiltRows).toBe(2);

    // Unchanged sync rebuilds 0 rows
    const second = cache.sync(g0, l0, { tubularSegments: 8, radialSegments: 6 });
    expect(second.rebuiltRows).toBe(0);

    // Recolouring ONLY row 1 rebuilds ONLY 1 row
    const g1 = changeColour(g0, { kind: 'row', rowIndex: 1 }, '#C7D4C0');
    const l1 = computeFabricLayout3D(g1);
    const third = cache.sync(g1, l1, { tubularSegments: 8, radialSegments: 6 });
    expect(third.rebuiltRows).toBe(1);
    expect(third.disposedRows).toBe(1);

    cache.disposeAll();
  });

  it('groups identical (type, colour) templates for InstancedMesh', () => {
    let g = startChain(14, '#D99BA6');
    g = addRow(g, 'single_crochet', { colour: '#D99BA6' });
    const grouped = groupForInstancing(g, 12);
    expect(grouped.mergedRowFallback).toBe(false);
    expect(grouped.instancedGroups.length).toBeGreaterThanOrEqual(2);
  });
});
