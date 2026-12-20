import { create } from 'zustand';
import {
  addRow,
  applyCommand,
  buildFromShapeProfile,
  changeColour,
  createCommandHistory,
  redo,
  startChain,
  startMagicRing,
  undo,
  type CommandHistory,
  type CoreStitchId,
  type CrochetGraph,
  type FabricMode,
  type ShapeProfileType,
} from '@crochet-studio/shared';

/**
 * Simulator state store backed by the pure crochet core CommandHistory.
 * The 3D scene reads topology strictly through selectors and never mutates it directly.
 */

export type SimulatorPreset = 'swatch_20x10' | 'sphere' | 'cylinder';
export type ColourEditScope = 'stitch' | 'row' | 'from_here';

export interface GenerateConfig {
  mode: FabricMode;
  shapeProfile: ShapeProfileType | 'ring';
  stitchType: CoreStitchId;
  stitchCount: number;
  rowCount: number;
  colour: string;
}

function buildInitialGraph(): CrochetGraph {
  let g = startChain(10, '#C7D4C0');
  g = addRow(g, 'single_crochet', { colour: '#D99BA6' });
  g = addRow(g, 'single_crochet', { colour: '#EBC6CC' });
  return g;
}

function buildGraphFromConfig(cfg: GenerateConfig): CrochetGraph {
  const safeCount = Math.max(4, Math.min(48, Math.round(cfg.stitchCount)));
  const safeRows = Math.max(1, Math.min(20, Math.round(cfg.rowCount)));

  if (cfg.mode === 'flat') {
    let g = startChain(safeCount, cfg.colour);
    for (let r = 1; r < safeRows; r++) {
      g = applyCommand(createCommandHistory(g), {
        kind: 'add_row',
        stitchType: cfg.stitchType,
        colour: cfg.colour,
      }).current;
    }
    return g;
  }

  if (cfg.shapeProfile === 'sphere') {
    return buildFromShapeProfile(
      { kind: 'sphere', stitchesPerRound: [6, 12, 18, 24, 24, 24, 18, 12, 6] },
      { mode: cfg.mode, stitchType: cfg.stitchType, colour: cfg.colour },
    );
  }

  if (cfg.shapeProfile === 'cylinder') {
    const profile = Array.from({ length: safeRows }, () => safeCount);
    return buildFromShapeProfile(
      { kind: 'cylinder', stitchesPerRound: profile },
      { mode: cfg.mode, stitchType: cfg.stitchType, colour: cfg.colour },
    );
  }

  if (cfg.shapeProfile === 'cone') {
    const profile = Array.from({ length: safeRows }, (_, i) => safeCount + i * 3);
    return buildFromShapeProfile(
      { kind: 'cone', stitchesPerRound: profile },
      { mode: cfg.mode, stitchType: cfg.stitchType, colour: cfg.colour },
    );
  }

  // Flat expanding ring
  let g = startMagicRing(safeCount, cfg.mode, cfg.colour);
  for (let r = 1; r < safeRows; r++) {
    g = applyCommand(createCommandHistory(g), {
      kind: 'add_round',
      stitchType: cfg.stitchType,
      targetCount: safeCount + r * 3,
      colour: cfg.colour,
    }).current;
  }
  return g;
}

interface SimulatorState {
  history: CommandHistory;
  graph: CrochetGraph;
  selectedStitchId: string | null;
  hoveredStitchId: string | null;
  yarnThickness: number;
  showHook: boolean;
  showStats: boolean;
  cameraResetNonce: number;
  lastError: string | null;

  generateFabric: (cfg: GenerateConfig) => void;
  setGraph: (graph: CrochetGraph) => void;
  addRowOrRound: (stitchType: CoreStitchId, colour: string) => void;
  addIncreaseAtSelection: () => void;
  addDecreaseAtSelection: () => void;
  applyColour: (scope: ColourEditScope, colour: string) => void;
  undoStep: () => void;
  redoStep: () => void;
  resetFabric: () => void;

  selectStitch: (id: string | null) => void;
  setHoveredStitch: (id: string | null) => void;
  setYarnThickness: (thickness: number) => void;
  setShowHook: (show: boolean) => void;
  setShowStats: (show: boolean) => void;
  triggerCameraReset: () => void;
  clearError: () => void;
}

const initialGraph = buildInitialGraph();

export const useSimulatorStore = create<SimulatorState>((set, get) => ({
  history: createCommandHistory(initialGraph),
  graph: initialGraph,
  selectedStitchId: null,
  hoveredStitchId: null,
  yarnThickness: 0.042,
  showHook: true,
  showStats: import.meta.env.DEV,
  cameraResetNonce: 0,
  lastError: null,

  generateFabric: (cfg) => {
    try {
      const next = buildGraphFromConfig(cfg);
      set({
        history: createCommandHistory(next),
        graph: next,
        selectedStitchId: null,
        cameraResetNonce: Date.now(),
        lastError: null,
      });
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : 'Could not generate fabric.' });
    }
  },

  setGraph: (next) => {
    set({
      history: createCommandHistory(next),
      graph: next,
      selectedStitchId: null,
      cameraResetNonce: Date.now(),
      lastError: null,
    });
  },

  addRowOrRound: (stitchType, colour) => {
    try {
      const { history } = get();
      const nextHistory =
        history.current.mode === 'flat'
          ? applyCommand(history, { kind: 'add_row', stitchType, colour })
          : applyCommand(history, { kind: 'add_round', stitchType, colour });
      set({ history: nextHistory, graph: nextHistory.current, lastError: null });
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : 'Could not add row/round.' });
    }
  },

  addIncreaseAtSelection: () => {
    try {
      const { history, selectedStitchId } = get();
      const latestRow = history.current.rows[history.current.rows.length - 1];
      if (!latestRow) return;
      const selectedNode = selectedStitchId ? history.current.nodes[selectedStitchId] : null;
      const rowIndex = selectedNode?.rowOrRoundIndex ?? latestRow.index;
      const targetRow = history.current.rows.find((r) => r.index === rowIndex) ?? latestRow;
      const atIndex = selectedNode
        ? Math.max(0, targetRow.stitchIds.indexOf(selectedNode.id))
        : 0;
      const nextHistory = applyCommand(history, {
        kind: 'add_increase',
        atIndex,
        rowIndex: targetRow.index,
      });
      set({ history: nextHistory, graph: nextHistory.current, lastError: null });
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : 'Cannot add increase here.' });
    }
  },

  addDecreaseAtSelection: () => {
    try {
      const { history, selectedStitchId } = get();
      const latestRow = history.current.rows[history.current.rows.length - 1];
      if (!latestRow) return;
      const selectedNode = selectedStitchId ? history.current.nodes[selectedStitchId] : null;
      const rowIndex = selectedNode?.rowOrRoundIndex ?? latestRow.index;
      const targetRow = history.current.rows.find((r) => r.index === rowIndex) ?? latestRow;
      const atIndex = selectedNode
        ? Math.max(0, Math.min(targetRow.stitchIds.length - 2, targetRow.stitchIds.indexOf(selectedNode.id)))
        : 0;
      const nextHistory = applyCommand(history, {
        kind: 'add_decrease',
        atIndex,
        rowIndex: targetRow.index,
      });
      set({ history: nextHistory, graph: nextHistory.current, selectedStitchId: null, lastError: null });
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : 'Cannot add decrease here.' });
    }
  },

  applyColour: (scope, colour) => {
    try {
      const { history, selectedStitchId } = get();
      const selectedNode = selectedStitchId ? history.current.nodes[selectedStitchId] : null;

      if (scope === 'stitch' && selectedNode) {
        const nextHistory = applyCommand(history, {
          kind: 'change_colour',
          scope: { kind: 'node', nodeId: selectedNode.id },
          colour,
        });
        set({ history: nextHistory, graph: nextHistory.current, lastError: null });
        return;
      }

      if (scope === 'row') {
        const rowIndex =
          selectedNode?.rowOrRoundIndex ??
          history.current.rows[history.current.rows.length - 1]?.index ??
          0;
        const nextHistory = applyCommand(history, {
          kind: 'change_colour',
          scope: { kind: 'row', rowIndex },
          colour,
        });
        set({ history: nextHistory, graph: nextHistory.current, lastError: null });
        return;
      }

      // 'from_here': colour from selected row (or latest row) onward
      const startRow =
        selectedNode?.rowOrRoundIndex ??
        history.current.rows[history.current.rows.length - 1]?.index ??
        0;
      let nextGraph = history.current;
      for (const row of history.current.rows) {
        if (row.index >= startRow) {
          nextGraph = changeColour(nextGraph, { kind: 'row', rowIndex: row.index }, colour);
        }
      }
      set({
        history: createCommandHistory(nextGraph),
        graph: nextGraph,
        lastError: null,
      });
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : 'Could not change colour.' });
    }
  },

  undoStep: () => {
    const nextHistory = undo(get().history);
    set({ history: nextHistory, graph: nextHistory.current, lastError: null });
  },

  redoStep: () => {
    const nextHistory = redo(get().history);
    set({ history: nextHistory, graph: nextHistory.current, lastError: null });
  },

  resetFabric: () => {
    const fresh = buildInitialGraph();
    set({
      history: createCommandHistory(fresh),
      graph: fresh,
      selectedStitchId: null,
      hoveredStitchId: null,
      cameraResetNonce: Date.now(),
      lastError: null,
    });
  },

  selectStitch: (selectedStitchId) => set({ selectedStitchId }),
  setHoveredStitch: (hoveredStitchId) => set({ hoveredStitchId }),
  setYarnThickness: (yarnThickness) => set({ yarnThickness }),
  setShowHook: (showHook) => set({ showHook }),
  setShowStats: (showStats) => set({ showStats }),
  triggerCameraReset: () => set((s) => ({ cameraResetNonce: s.cameraResetNonce + 1 })),
  clearError: () => set({ lastError: null }),
}));

// Pure read-only selectors
export const selectGraph = (s: SimulatorState): CrochetGraph => s.graph;
export const selectSelectedStitchId = (s: SimulatorState): string | null => s.selectedStitchId;
export const selectHoveredStitchId = (s: SimulatorState): string | null => s.hoveredStitchId;
export const selectYarnThickness = (s: SimulatorState): number => s.yarnThickness;
export const selectShowHook = (s: SimulatorState): boolean => s.showHook;
export const selectShowStats = (s: SimulatorState): boolean => s.showStats;
export const selectCanUndo = (s: SimulatorState): boolean => s.history.cursor > 0;
export const selectCanRedo = (s: SimulatorState): boolean => s.history.cursor < s.history.commands.length;
