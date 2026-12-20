import type { CrochetGraph, StitchNode } from '@crochet-studio/shared';
import type * as THREE from 'three';
import {
  buildStitchTubeGeometry,
  disposeGeometry,
  mergeRowGeometries,
  type YarnGeometryConfig,
} from './yarnGeometry';
import type { FabricLayout3D } from './layout';

/**
 * Row-level merged mesh cache & InstancedMesh template grouping utilities.
 * Rebuilds ONLY rows whose signature changed and disposes removed row geometries.
 */

export interface RowMeshEntry {
  readonly rowIndex: number;
  readonly signature: string;
  readonly geometry: THREE.BufferGeometry;
  readonly stitchCount: number;
}

export function computeRowSignature(
  graph: CrochetGraph,
  rowIndex: number,
  config: YarnGeometryConfig,
): string {
  const row = graph.rows.find((r) => r.index === rowIndex);
  if (!row) return '';
  const parts = row.stitchIds.map((id) => {
    const n = graph.nodes[id];
    return n ? `${n.id}:${n.type}:${n.colour}` : id;
  });
  return `${config.thickness ?? 0.042}|${config.tubularSegments ?? 14}|${config.radialSegments ?? 7}|${parts.join(',')}`;
}

export class RowMeshCache {
  private readonly entries = new Map<number, RowMeshEntry>();

  sync(
    graph: CrochetGraph,
    layout: FabricLayout3D,
    config: YarnGeometryConfig,
  ): {
    entries: RowMeshEntry[];
    rebuiltRows: number;
    disposedRows: number;
  } {
    const activeRowIndices = new Set(graph.rows.map((r) => r.index));
    let disposedRows = 0;
    let rebuiltRows = 0;

    // Dispose removed rows.
    for (const [rowIdx, entry] of this.entries.entries()) {
      if (!activeRowIndices.has(rowIdx)) {
        disposeGeometry(entry.geometry);
        this.entries.delete(rowIdx);
        disposedRows += 1;
      }
    }

    // Build or reuse rows.
    for (const row of graph.rows) {
      const signature = computeRowSignature(graph, row.index, config);
      const existing = this.entries.get(row.index);
      if (existing && existing.signature === signature) {
        continue;
      }

      if (existing) {
        disposeGeometry(existing.geometry);
        disposedRows += 1;
      }

      const stitchGeometries: THREE.BufferGeometry[] = [];
      for (const id of row.stitchIds) {
        const node = graph.nodes[id];
        const placement = layout.placements[id];
        if (!node || !placement) continue;
        stitchGeometries.push(buildStitchTubeGeometry(node, placement, config));
      }

      const merged = mergeRowGeometries(stitchGeometries);
      this.entries.set(row.index, {
        rowIndex: row.index,
        signature,
        geometry: merged,
        stitchCount: stitchGeometries.length,
      });
      rebuiltRows += 1;
    }

    return {
      entries: Array.from(this.entries.values()).sort((a, b) => a.rowIndex - b.rowIndex),
      rebuiltRows,
      disposedRows,
    };
  }

  disposeAll(): void {
    for (const entry of this.entries.values()) {
      disposeGeometry(entry.geometry);
    }
    this.entries.clear();
  }
}

export interface InstancedTemplateGroup {
  readonly key: string;
  readonly stitchType: StitchNode['type'];
  readonly colour: string;
  readonly nodes: StitchNode[];
}

/**
 * Groups stitches sharing an identical (type, colour) template for InstancedMesh rendering.
 */
export function groupForInstancing(
  graph: CrochetGraph,
  minGroupSize = 12,
): {
  instancedGroups: InstancedTemplateGroup[];
  mergedRowFallback: boolean;
} {
  const buckets = new Map<string, InstancedTemplateGroup>();

  for (const node of Object.values(graph.nodes)) {
    const key = `${node.type}::${node.colour}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.nodes.push(node);
    } else {
      buckets.set(key, {
        key,
        stitchType: node.type,
        colour: node.colour,
        nodes: [node],
      });
    }
  }

  const instancedGroups: InstancedTemplateGroup[] = [];
  for (const group of buckets.values()) {
    if (group.nodes.length >= minGroupSize) {
      instancedGroups.push(group);
    }
  }

  return {
    instancedGroups,
    mergedRowFallback: instancedGroups.length === 0,
  };
}
