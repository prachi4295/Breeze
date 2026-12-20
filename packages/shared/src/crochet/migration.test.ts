import { describe, expect, it } from 'vitest';
import { CrochetTopologyError } from './graph.js';
import {
  CURRENT_SIMULATOR_DOC_VERSION,
  migrateSimulatorDocument,
} from './migration.js';
import { startChain } from './operations.js';

describe('simulator document versioning and migration', () => {
  it('migrates v1 bare CrochetGraph to v2 envelope cleanly', () => {
    const v1Graph = startChain(6, '#D99BA6');
    const v2 = migrateSimulatorDocument(v1Graph, 'proj-123');

    expect(v2.docVersion).toBe(CURRENT_SIMULATOR_DOC_VERSION);
    expect(v2.projectId).toBe('proj-123');
    expect(v2.graph).toEqual(v1Graph);
    expect(v2.storageHint).toBe('dynamodb_inline');
  });

  it('passes through valid v2 documents and rejects unknown versions', () => {
    const v2 = migrateSimulatorDocument(startChain(4, '#C7D4C0'), 'proj-1');
    const again = migrateSimulatorDocument(v2);
    expect(again).toEqual(v2);

    expect(() => migrateSimulatorDocument({ docVersion: 99 })).toThrow(CrochetTopologyError);
    expect(() => migrateSimulatorDocument(null)).toThrow(CrochetTopologyError);
  });
});
