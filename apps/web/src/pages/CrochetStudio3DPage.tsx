import * as React from 'react';
import { Component, lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  addRow,
  changeColour,
  CORE_STITCH_DEFINITIONS,
  startChain,
  type CoreStitchId,
  type FabricMode,
  type ShapeProfileType,
} from '@crochet-studio/shared';
import {
  Box,
  Layers,
  Play,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/common';
import { appConfig } from '@/config/env';
import {
  selectCanRedo,
  selectCanUndo,
  selectGraph,
  selectSelectedStitchId,
  selectShowHook,
  selectYarnThickness,
  useSimulatorStore,
  type ColourEditScope,
} from '@/features/crochet-simulator/simulatorStore';
import { createProjectStorage } from '@/services/projectStorage';
import { useToastStore } from '@/stores/toastStore';

const CrochetSimulatorScene = lazy(() =>
  import('@/features/crochet-simulator/CrochetSimulatorScene').then((m) => ({
    default: m.CrochetSimulatorScene,
  })),
);

const COLOUR_PRESETS = [
  { name: 'Dusty Rose', hex: '#D99BA6' },
  { name: 'Muted Pink', hex: '#EBC6CC' },
  { name: 'Lavender', hex: '#DCD4EF' },
  { name: 'Sage', hex: '#C7D4C0' },
  { name: 'Ivory', hex: '#FFF9F2' },
  { name: 'Charcoal', hex: '#343239' },
] as const;

const STORAGE_KEY = 'active-document';

const DEMO_STEPS = [
  { label: 'Step 1: Starting chain of 8' },
  { label: 'Step 2: Add first row of single crochet' },
  { label: 'Step 3: Add second row of single crochet' },
  { label: 'Step 4: Change Row 2 colour to Lavender' },
  { label: 'Step 5: Add increases to Row 2' },
  { label: 'Step 6: Rotate/zoom & inspect stitch connections' },
] as const;

class SceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false };
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  override render(): React.ReactNode {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export function CrochetStudio3DPage(): React.JSX.Element {
  const graph = useSimulatorStore(selectGraph);
  const selectedId = useSimulatorStore(selectSelectedStitchId);
  const yarnThickness = useSimulatorStore(selectYarnThickness);
  const showHook = useSimulatorStore(selectShowHook);
  const canUndo = useSimulatorStore(selectCanUndo);
  const canRedo = useSimulatorStore(selectCanRedo);
  const lastError = useSimulatorStore((s) => s.lastError);

  const {
    generateFabric,
    setGraph,
    addRowOrRound,
    addIncreaseAtSelection,
    addDecreaseAtSelection,
    applyColour,
    undoStep,
    redoStep,
    resetFabric,
    selectStitch,
    setYarnThickness,
    setShowHook,
    triggerCameraReset,
    clearError,
  } = useSimulatorStore();

  const pushToast = useToastStore((s) => s.push);
  const storage = useMemo(() => createProjectStorage(appConfig.demoMode), []);
  const webglSupported = useMemo(() => detectWebGLSupport(), []);

  const [viewMode, setViewMode] = useState<'3d' | 'fallback'>(webglSupported ? '3d' : 'fallback');
  const [stitchType, setStitchType] = useState<CoreStitchId>('single_crochet');
  const [stitchCount, setStitchCount] = useState('10');
  const [rowCount, setRowCount] = useState('4');
  const [mode, setMode] = useState<FabricMode>('flat');
  const [shapeProfile, setShapeProfile] = useState<ShapeProfileType | 'ring'>('sphere');
  const [colour, setColour] = useState('#D99BA6');
  const [colourScope, setColourScope] = useState<ColourEditScope>('row');
  const [demoStep, setDemoStep] = useState<number | null>(null);

  const orderedStitchIds = useMemo(
    () => graph.rows.flatMap((row) => row.stitchIds),
    [graph.rows],
  );
  const selectedNode = selectedId ? graph.nodes[selectedId] ?? null : null;
  const totalStitches = Object.keys(graph.nodes).length;

  useEffect(() => {
    if (demoStep === null) return;
    if (demoStep === 0) {
      setGraph(startChain(8, '#C7D4C0'));
    } else if (demoStep === 1) {
      setGraph(addRow(startChain(8, '#C7D4C0'), 'single_crochet', { colour: '#D99BA6' }));
    } else if (demoStep === 2) {
      const r1 = addRow(startChain(8, '#C7D4C0'), 'single_crochet', { colour: '#D99BA6' });
      setGraph(addRow(r1, 'single_crochet', { colour: '#EBC6CC' }));
    } else if (demoStep === 3) {
      let g = addRow(startChain(8, '#C7D4C0'), 'single_crochet', { colour: '#D99BA6' });
      g = addRow(g, 'single_crochet', { colour: '#EBC6CC' });
      g = changeColour(g, { kind: 'row', rowIndex: 2 }, '#DCD4EF');
      setGraph(g);
    } else if (demoStep === 4) {
      let g = addRow(startChain(8, '#C7D4C0'), 'single_crochet', { colour: '#D99BA6' });
      g = addRow(g, 'single_crochet', { colour: '#EBC6CC' });
      g = changeColour(g, { kind: 'row', rowIndex: 2 }, '#DCD4EF');
      setGraph(g);
      const r2 = g.rows[2]!.stitchIds.find((id) => !g.nodes[id]!.isTurningChain);
      if (r2) {
        selectStitch(r2);
        useSimulatorStore.getState().addIncreaseAtSelection();
      }
    } else if (demoStep === 5) {
      const current = useSimulatorStore.getState().graph;
      const sample = current.rows[2]?.stitchIds.find((id) => !current.nodes[id]!.isTurningChain);
      if (sample) selectStitch(sample);
      return;
    }

    const timer = window.setTimeout(() => {
      setDemoStep((prev) => (prev !== null && prev < DEMO_STEPS.length - 1 ? prev + 1 : prev));
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [demoStep, setGraph, selectStitch]);

  const handleTreeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (orderedStitchIds.length === 0) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const currentIdx = selectedId ? orderedStitchIds.indexOf(selectedId) : -1;
    const nextIdx =
      event.key === 'ArrowDown'
        ? Math.min(orderedStitchIds.length - 1, currentIdx + 1)
        : Math.max(0, currentIdx <= 0 ? 0 : currentIdx - 1);
    const nextId = orderedStitchIds[nextIdx];
    if (nextId) selectStitch(nextId);
  };

  const handleSave = async (): Promise<void> => {
    try {
      await storage.save(STORAGE_KEY, graph);
      pushToast({
        title: 'Simulator saved',
        description: `Saved ${totalStitches} stitch(es) to localStorage (demo mode).`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Save unavailable',
        description: err instanceof Error ? err.message : 'Unable to save.',
        variant: 'error',
      });
    }
  };

  const handleLoad = async (): Promise<void> => {
    try {
      const loaded = await storage.load(STORAGE_KEY);
      if (!loaded) {
        pushToast({ title: 'Nothing saved yet', description: 'Save a fabric first.', variant: 'info' });
        return;
      }
      setGraph(loaded);
      pushToast({
        title: 'Simulator loaded',
        description: `Restored ${Object.keys(loaded.nodes).length} stitch(es).`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Load failed',
        description: err instanceof Error ? err.message : 'Unable to load.',
        variant: 'error',
      });
    }
  };

  const fallbackView = (
    <div
      className="h-[440px] overflow-y-auto rounded-2xl border border-charcoal/12 bg-cream/85 p-4"
      role="region"
      aria-label="Accessible non-3D stitch map fallback"
    >
      <p className="mb-3 text-xs text-charcoal-muted">
        Non-3D stitch view: {totalStitches} stitch(es) across {graph.rows.length} row(s)/round(s) (
        {graph.mode}). Click any stitch or use the keyboard stitch list.
      </p>
      <div className="space-y-3">
        {graph.rows.map((row) => (
          <div key={row.index} className="space-y-1">
            <p className="text-[11px] font-semibold text-charcoal">
              Row/Round {row.index} ({row.stitchIds.length} nodes, {row.loopCount} loops,{' '}
              {row.direction})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {row.stitchIds.map((id) => {
                const node = graph.nodes[id];
                if (!node) return null;
                const isSelected = selectedId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectStitch(id)}
                    className={`rounded-lg border px-2 py-1 font-mono text-[11px] cursor-pointer ${
                      isSelected ? 'border-charcoal bg-charcoal text-ivory' : 'border-charcoal/20 text-charcoal'
                    }`}
                    style={isSelected ? undefined : { backgroundColor: node.colour }}
                  >
                    {CORE_STITCH_DEFINITIONS[node.type].abbreviation}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sage">Real Topology Engine</Badge>
            <Badge variant="lavender">
              {totalStitches} stitches · {graph.rows.length} rows/rounds
            </Badge>
            {demoStep !== null && (
              <Badge variant="rose">{DEMO_STEPS[demoStep]?.label}</Badge>
            )}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">
            3D Crochet Studio
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Interactive simulator powered by the pure crochet topology graph with row-merged
            procedural TubeGeometry and full keyboard navigation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="accent" onClick={() => setDemoStep(0)}>
            <Play className="h-4 w-4" aria-hidden="true" />
            Run demo
          </Button>
          <Button
            variant={viewMode === '3d' ? 'default' : 'outline'}
            disabled={!webglSupported}
            onClick={() => setViewMode('3d')}
          >
            <Box className="h-4 w-4" aria-hidden="true" />
            3D View
          </Button>
          <Button
            variant={viewMode === 'fallback' ? 'default' : 'outline'}
            onClick={() => setViewMode('fallback')}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            Non-3D View
          </Button>
        </div>
      </div>

      {lastError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-charcoal/20 bg-muted-pink/60 px-4 py-2.5 text-xs text-charcoal"
        >
          <span>{lastError}</span>
          <Button size="sm" variant="ghost" onClick={clearError}>
            Dismiss
          </Button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-4">
        {/* Left: Controls Panel */}
        <Card className="xl:col-span-1">
          <CardHeader>
            <CardTitle>Controls</CardTitle>
            <CardDescription>Generate and edit the topology graph</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select
              label="Construction Mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as FabricMode)}
            >
              <option value="flat">Flat rows</option>
              <option value="spiral">In the round (spiral)</option>
              <option value="joined_round">In the round (joined)</option>
            </Select>

            {mode !== 'flat' && (
              <Select
                label="Shape Profile"
                value={shapeProfile}
                onChange={(e) => setShapeProfile(e.target.value as ShapeProfileType | 'ring')}
              >
                <option value="ring">Flat ring</option>
                <option value="sphere">Sphere (6,12,18,24,24,24,18,12,6)</option>
                <option value="cylinder">Cylinder</option>
                <option value="cone">Cone</option>
              </Select>
            )}

            <Select
              label="Stitch Type"
              value={stitchType}
              onChange={(e) => setStitchType(e.target.value as CoreStitchId)}
            >
              <option value="single_crochet">Single crochet (sc)</option>
              <option value="half_double_crochet">Half double crochet (hdc)</option>
              <option value="double_crochet">Double crochet (dc)</option>
              <option value="slip_stitch">Slip stitch (slst)</option>
            </Select>

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Stitch Count"
                type="number"
                min={4}
                max={48}
                value={stitchCount}
                onChange={(e) => setStitchCount(e.target.value)}
              />
              <Input
                label="Rows / Rounds"
                type="number"
                min={1}
                max={20}
                value={rowCount}
                onChange={(e) => setRowCount(e.target.value)}
              />
            </div>

            <Button
              className="w-full"
              onClick={() =>
                generateFabric({
                  mode,
                  shapeProfile,
                  stitchType,
                  stitchCount: Number(stitchCount) || 10,
                  rowCount: Number(rowCount) || 4,
                  colour,
                })
              }
            >
              Generate
            </Button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button size="sm" variant="secondary" onClick={() => addRowOrRound(stitchType, colour)}>
                Add Row/Round
              </Button>
              <Button size="sm" variant="outline" onClick={triggerCameraReset}>
                Reset View
              </Button>
              <Button size="sm" variant="outline" onClick={addIncreaseAtSelection}>
                Add Increase
              </Button>
              <Button size="sm" variant="outline" onClick={addDecreaseAtSelection}>
                Add Decrease
              </Button>
            </div>

            <div className="space-y-2 border-t border-charcoal/10 pt-3">
              <label className="block text-xs font-medium text-charcoal">
                Yarn Thickness ({yarnThickness.toFixed(3)})
                <input
                  type="range"
                  min={0.025}
                  max={0.075}
                  step={0.005}
                  value={yarnThickness}
                  onChange={(e) => setYarnThickness(Number(e.target.value))}
                  className="mt-1 w-full accent-charcoal"
                />
              </label>

              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-charcoal" htmlFor="yarn-colour-picker">
                  Colour
                </label>
                <input
                  id="yarn-colour-picker"
                  type="color"
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-charcoal/20 bg-ivory"
                />
                <div className="flex flex-wrap gap-1">
                  {COLOUR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      aria-label={`Select colour ${preset.name}`}
                      onClick={() => setColour(preset.hex)}
                      className={`h-6 w-6 rounded-full border cursor-pointer ${
                        colour === preset.hex ? 'border-2 border-charcoal' : 'border-charcoal/25'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                      title={preset.name}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Select
                  label="Colour Scope"
                  value={colourScope}
                  onChange={(e) => setColourScope(e.target.value as ColourEditScope)}
                >
                  <option value="stitch">Selected stitch</option>
                  <option value="row">Row / round</option>
                  <option value="from_here">From here onward</option>
                </Select>
                <Button
                  size="sm"
                  variant="secondary"
                  className="self-end"
                  onClick={() => applyColour(colourScope, colour)}
                >
                  Apply
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-charcoal/10 pt-3">
              <Button size="sm" variant="outline" disabled={!canUndo} onClick={undoStep}>
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Undo
              </Button>
              <Button size="sm" variant="outline" disabled={!canRedo} onClick={redoStep}>
                <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Redo
              </Button>
              <Button size="sm" variant="ghost" onClick={resetFabric}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-charcoal/10 pt-3">
              <Button
                size="sm"
                variant="outline"
                disabled={!appConfig.demoMode}
                onClick={() => void handleSave()}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save Local
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!appConfig.demoMode}
                onClick={() => void handleLoad()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Load Local
              </Button>
            </div>

            <label className="flex items-center gap-2 text-xs text-charcoal cursor-pointer">
              <input
                type="checkbox"
                checked={showHook}
                onChange={(e) => setShowHook(e.target.checked)}
                className="h-4 w-4 accent-charcoal"
              />
              Show crochet hook prop
            </label>
          </CardContent>
        </Card>

        {/* Center: 3D Viewport */}
        <div className="xl:col-span-2 space-y-3">
          {viewMode === '3d' && webglSupported ? (
            <div className="relative h-[440px] overflow-hidden rounded-2xl border border-charcoal/12 bg-cream">
              <SceneErrorBoundary fallback={fallbackView}>
                <Suspense fallback={fallbackView}>
                  <CrochetSimulatorScene />
                </Suspense>
              </SceneErrorBoundary>
            </div>
          ) : (
            fallbackView
          )}
          <p className="text-xs text-charcoal-muted">
            Tip: Drag to rotate, scroll to zoom, right-drag to pan, click any stitch to focus &amp;
            inspect. Keyboard users can navigate all stitches in the list to the right.
          </p>
        </div>

        {/* Right: Inspector + Keyboard Stitch Tree */}
        <div className="space-y-4 xl:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Stitch Inspector</CardTitle>
              <CardDescription>Topology links &amp; loop connections</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {selectedNode ? (
                <>
                  <p>
                    <strong>ID:</strong> <code>{selectedNode.id}</code>
                  </p>
                  <p>
                    <strong>Type:</strong> {CORE_STITCH_DEFINITIONS[selectedNode.type].name} (
                    <code>{CORE_STITCH_DEFINITIONS[selectedNode.type].abbreviation}</code>)
                  </p>
                  <p>
                    <strong>Row/Round:</strong> {selectedNode.rowOrRoundIndex} (index{' '}
                    {selectedNode.indexInRow})
                  </p>
                  <p className="flex items-center gap-2">
                    <strong>Colour:</strong>
                    <span
                      className="inline-block h-3.5 w-3.5 rounded-full border border-charcoal/30"
                      style={{ backgroundColor: selectedNode.colour }}
                    />
                    <code>{selectedNode.colour}</code>
                  </p>
                  <p>
                    <strong>State:</strong> {selectedNode.completionState}
                  </p>
                  <p>
                    <strong>Input loops:</strong>{' '}
                    {selectedNode.inputLoopIds.length > 0
                      ? selectedNode.inputLoopIds.join(', ')
                      : 'none (foundation)'}
                  </p>
                  <p>
                    <strong>Output loops:</strong> {selectedNode.outputLoopIds.join(', ')}
                  </p>
                  <p>
                    <strong>Neighbours:</strong> L={selectedNode.left ?? '—'}, R=
                    {selectedNode.right ?? '—'}, Below=[{selectedNode.below.join(', ') || '—'}],
                    Above=[{selectedNode.above.join(', ') || '—'}]
                  </p>
                </>
              ) : (
                <p className="text-charcoal-muted">
                  Click a stitch in 3D or select one from the keyboard list below.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Keyboard Stitch List</CardTitle>
              <CardDescription>Use Up/Down arrow keys to step through stitches</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                role="listbox"
                aria-label="Stitches in topology graph"
                tabIndex={0}
                onKeyDown={handleTreeKeyDown}
                className="max-h-56 overflow-y-auto rounded-xl border border-charcoal/15 bg-ivory p-1.5 space-y-1"
              >
                {orderedStitchIds.map((id) => {
                  const node = graph.nodes[id];
                  if (!node) return null;
                  const active = selectedId === id;
                  return (
                    <div
                      key={id}
                      role="option"
                      aria-selected={active}
                      onClick={() => selectStitch(id)}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-[11px] cursor-pointer ${
                        active ? 'bg-charcoal text-ivory' : 'text-charcoal hover:bg-cream'
                      }`}
                    >
                      <span>
                        R{node.rowOrRoundIndex}:{CORE_STITCH_DEFINITIONS[node.type].abbreviation} (
                        {id})
                      </span>
                      <span
                        className="h-3 w-3 rounded-full border border-charcoal/25"
                        style={{ backgroundColor: node.colour }}
                        aria-hidden="true"
                      />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
