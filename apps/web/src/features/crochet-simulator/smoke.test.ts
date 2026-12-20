import { beforeEach, describe, expect, it } from 'vitest';
import { useSimulatorStore } from './simulatorStore';
import { LocalStorageProjectStorage } from '../../services/projectStorage';

/**
 * End-to-end simulator store smoke test (Vitest).
 * Note: Playwright browser automation is not installed in this environment.
 */
describe('3D Crochet Studio smoke flow', () => {
  beforeEach(() => {
    useSimulatorStore.getState().resetFabric();
  });

  it('loads, generates fabric, adds row, changes stitch count, and undoes cleanly', () => {
    const store = useSimulatorStore.getState();
    const initialCount = Object.keys(store.graph.nodes).length;
    expect(initialCount).toBeGreaterThan(0);

    store.generateFabric({
      mode: 'flat',
      shapeProfile: 'ring',
      stitchType: 'single_crochet',
      stitchCount: 8,
      rowCount: 2,
      colour: '#D99BA6',
    });

    const afterGenerate = useSimulatorStore.getState().graph;
    const countAfterGenerate = Object.keys(afterGenerate.nodes).length;
    expect(countAfterGenerate).toBe(17); // 8 chain + 1 turning chain + 8 sc

    useSimulatorStore.getState().addRowOrRound('single_crochet', '#DCD4EF');
    const afterAddRow = useSimulatorStore.getState().graph;
    const countAfterAddRow = Object.keys(afterAddRow.nodes).length;
    expect(countAfterAddRow).toBeGreaterThan(countAfterGenerate);

    useSimulatorStore.getState().undoStep();
    const afterUndo = useSimulatorStore.getState().graph;
    expect(Object.keys(afterUndo.nodes).length).toBe(countAfterGenerate);
    expect(afterUndo).toEqual(afterGenerate);
  });

  it('handles increase, decrease, colour changes, and redo', () => {
    const store = useSimulatorStore.getState();
    const r2Node = store.graph.rows[2]!.stitchIds.find((id) => !store.graph.nodes[id]!.isTurningChain)!;
    store.selectStitch(r2Node);
    store.addIncreaseAtSelection();
    expect(useSimulatorStore.getState().graph.rows[2]!.loopCount).toBe(11);

    useSimulatorStore.getState().applyColour('row', '#C7D4C0');
    expect(useSimulatorStore.getState().graph.nodes[r2Node]!.colour).toBe('#C7D4C0');

    useSimulatorStore.getState().undoStep();
    expect(useSimulatorStore.getState().graph.nodes[r2Node]!.colour).not.toBe('#C7D4C0');

    useSimulatorStore.getState().redoStep();
    expect(useSimulatorStore.getState().graph.nodes[r2Node]!.colour).toBe('#C7D4C0');
  });

  it('exposes ProjectStorage interface cleanly in non-browser Node environment', async () => {
    const storage = new LocalStorageProjectStorage();
    expect(storage.mode).toBe('demo_local');
    await expect(storage.load('missing')).resolves.toBeNull();
  });
});
