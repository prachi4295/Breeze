import { describe, expect, it } from 'vitest';
import {
  addDecrease,
  addIncrease,
  addRound,
  addRow,
  applyCommand,
  buildFromShapeProfile,
  changeColour,
  CORE_STITCH_DEFINITIONS,
  createCommandHistory,
  CrochetTopologyError,
  fromJSON,
  getRowLoopCount,
  redo,
  startChain,
  startMagicRing,
  toJSON,
  undo,
  validateGraph,
} from './index.js';

describe('pure crochet core (packages/shared/src/crochet)', () => {
  it('defines all 8 core stitches as data with yarn paths and net count deltas', () => {
    const keys = Object.keys(CORE_STITCH_DEFINITIONS);
    expect(keys).toEqual(
      expect.arrayContaining([
        'chain',
        'slip_stitch',
        'single_crochet',
        'half_double_crochet',
        'double_crochet',
        'increase',
        'decrease',
        'magic_ring',
      ]),
    );
    expect(CORE_STITCH_DEFINITIONS.increase.netCountChange).toBe(1);
    expect(CORE_STITCH_DEFINITIONS.decrease.netCountChange).toBe(-1);
    expect(CORE_STITCH_DEFINITIONS.single_crochet.netCountChange).toBe(0);
    for (const def of Object.values(CORE_STITCH_DEFINITIONS)) {
      expect(def.yarnPath.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('startChain(N) yields exactly N nodes', () => {
    const g = startChain(10);
    expect(Object.keys(g.nodes)).toHaveLength(10);
    expect(g.rows[0]?.stitchIds).toHaveLength(10);
    expect(g.rows[0]?.loopCount).toBe(10);
  });

  it('adds a row of sc linked to distinct input loops with alternating direction & turning chains', () => {
    const base = startChain(8);
    const withRow1 = addRow(base, 'single_crochet');
    const row1 = withRow1.rows[1]!;
    expect(row1.direction).toBe('reverse');
    expect(row1.turningChainCount).toBe(1);

    const scNodes = row1.stitchIds
      .map((id) => withRow1.nodes[id]!)
      .filter((n) => !n.isTurningChain);
    expect(scNodes).toHaveLength(8);

    const usedInputs = new Set(scNodes.flatMap((n) => n.inputLoopIds));
    expect(usedInputs.size).toBe(8);

    const chainLoops = new Set(
      base.rows[0]!.stitchIds.flatMap((id) => base.nodes[id]!.outputLoopIds),
    );
    for (const loopId of usedInputs) {
      expect(chainLoops.has(loopId)).toBe(true);
    }

    const withRow2 = addRow(withRow1, 'half_double_crochet');
    expect(withRow2.rows[2]?.direction).toBe('forward');
    expect(withRow2.rows[2]?.turningChainCount).toBe(2);
    // Original graph untouched (immutability)
    expect(base.rows).toHaveLength(1);
  });

  it('increase adds exactly one output loop and decrease removes exactly one', () => {
    const g0 = startMagicRing(6, 'spiral');
    const g1 = addRound(g0, 'single_crochet');
    expect(getRowLoopCount(g1, 1)).toBe(6);

    const gInc = addIncrease(g1, 0);
    expect(getRowLoopCount(gInc, 1)).toBe(7);

    const gDec = addDecrease(g1, 0);
    expect(getRowLoopCount(gDec, 1)).toBe(5);
    expect(gDec.rows[1]!.stitchIds).toHaveLength(5);
  });

  it('builds a sphere profile [6,12,18,24,24,24,18,12,6] with exact loop counts per round', () => {
    const profile = [6, 12, 18, 24, 24, 24, 18, 12, 6];
    const sphere = buildFromShapeProfile(
      { kind: 'sphere', stitchesPerRound: profile },
      { mode: 'spiral', stitchType: 'single_crochet' },
    );

    expect(sphere.rows.map((r) => getRowLoopCount(sphere, r.index))).toEqual(profile);
    expect(() => validateGraph(sphere)).not.toThrow();
  });

  it('supports cylinder and cone shape profiles', () => {
    const cylinder = buildFromShapeProfile({ kind: 'cylinder', stitchesPerRound: [8, 8, 8, 8] });
    expect(cylinder.rows.map((r) => getRowLoopCount(cylinder, r.index))).toEqual([8, 8, 8, 8]);

    const cone = buildFromShapeProfile({ kind: 'cone', stitchesPerRound: [6, 9, 12, 15] });
    expect(cone.rows.map((r) => getRowLoopCount(cone, r.index))).toEqual([6, 9, 12, 15]);
  });

  it('supports scoped immutable colour changes', () => {
    const g0 = startChain(4, '#D99BA6');
    const g1 = addRow(g0, 'single_crochet');
    const gRow = changeColour(g1, { kind: 'row', rowIndex: 1 }, '#DCD4EF');
    expect(gRow.nodes[gRow.rows[0]!.stitchIds[0]!]!.colour).toBe('#D99BA6');
    expect(gRow.nodes[gRow.rows[1]!.stitchIds[0]!]!.colour).toBe('#DCD4EF');

    const gAll = changeColour(gRow, { kind: 'all' }, '#C7D4C0');
    expect(Object.values(gAll.nodes).every((n) => n.colour === '#C7D4C0')).toBe(true);
    expect(gRow.nodes[gRow.rows[0]!.stitchIds[0]!]!.colour).toBe('#D99BA6');
  });

  it('undo and redo via serialisable command history restore identical graphs', () => {
    const base = startMagicRing(6, 'joined_round');
    let h = createCommandHistory(base);
    h = applyCommand(h, { kind: 'add_round', stitchType: 'single_crochet', targetCount: 12 });
    const afterRound1 = h.current;
    h = applyCommand(h, { kind: 'change_colour', scope: { kind: 'row', rowIndex: 1 }, colour: '#C7D4C0' });
    const afterColour = h.current;

    const undoneOnce = undo(h);
    expect(undoneOnce.current).toEqual(afterRound1);

    const undoneTwice = undo(undoneOnce);
    expect(undoneTwice.current).toEqual(base);

    const redoneOnce = redo(undoneTwice);
    expect(redoneOnce.current).toEqual(afterRound1);

    const redoneTwice = redo(redoneOnce);
    expect(redoneTwice.current).toEqual(afterColour);
  });

  it('rejects invalid graphs with descriptive errors', () => {
    const valid = addRow(startChain(4), 'single_crochet');
    const scId = valid.rows[1]!.stitchIds.find((id) => !valid.nodes[id]!.isTurningChain)!;
    const broken = {
      ...valid,
      nodes: {
        ...valid.nodes,
        [scId]: {
          ...valid.nodes[scId]!,
          inputLoopIds: ['nonexistent_loop'],
        },
      },
    };
    expect(() => validateGraph(broken)).toThrow(CrochetTopologyError);
  });

  it('round-trips via versioned toJSON / fromJSON and rejects unsupported versions', () => {
    const graph = buildFromShapeProfile({ kind: 'sphere', stitchesPerRound: [6, 12, 6] });
    const json = toJSON(graph);
    const parsed = fromJSON(json);
    expect(parsed).toEqual(graph);

    const badVersion = json.replace('"version":1', '"version":99');
    expect(() => fromJSON(badVersion)).toThrow(CrochetTopologyError);
    expect(() => fromJSON('{invalid json')).toThrow(CrochetTopologyError);
  });
});
