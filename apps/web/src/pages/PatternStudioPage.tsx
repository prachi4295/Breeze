import * as React from 'react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  compileSectionToGraph,
  CrochetPatternSchema,
  GOLDEN_TEDDY_BEAR_PATTERN,
  parsePatternText,
  validatePatternPart,
  type ConstructionType,
  type CrochetPattern,
  type Difficulty,
  type PatternRow,
} from '@crochet-studio/shared';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  FolderPlus,
  Printer,
  Save,
  XCircle,
} from 'lucide-react';
import { useSimulatorStore } from '@/features/crochet-simulator/simulatorStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { appConfig } from '@/config/env';
import { services } from '@/services';

const DEFAULT_NOTATION = [
  '# Spiral Cotton Coaster',
  'Round 1: mr, sc 6 (6)',
  'Round 2: *inc* x6 (12)',
  'Round 3: *sc 1, inc 1* x6 (18)',
  'Round 4: *sc 2, inc 1* x6 (24)',
].join('\n');

function serializeRowsToText(rows: readonly PatternRow[]): string {
  return rows
    .map((row) => {
      const grouped = new Map<string, string[]>();
      const parts: string[] = [];

      for (const step of row.steps) {
        if (step.repeatGroup) {
          const key = `${step.repeatGroup.times}|${step.repeatGroup.label ?? ''}`;
          const list = grouped.get(key) ?? [];
          list.push(step.count > 1 ? `${step.stitch} ${step.count}` : step.stitch);
          grouped.set(key, list);
        } else {
          parts.push(step.count > 1 ? `${step.stitch} ${step.count}` : step.stitch);
        }
      }

      for (const [key, tokens] of grouped.entries()) {
        const times = key.split('|')[0] ?? '1';
        parts.push(`*${tokens.join(', ')}* x${times}`);
      }

      return `${row.label}: ${parts.join(', ')} (${row.expectedStitchCount})`;
    })
    .join('\n');
}

export function PatternStudioPage(): React.JSX.Element {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const requestedId = searchParams.get('patternId');

  const { data: savedPatterns } = useQuery({
    queryKey: ['patterns'],
    queryFn: () => services.data.listPatterns(),
    enabled: appConfig.demoMode,
  });

  const existing = useMemo(
    () => (requestedId ? savedPatterns?.find((p) => p.id === requestedId) : undefined),
    [requestedId, savedPatterns],
  );

  const [title, setTitle] = useState(existing?.title ?? 'Untitled Spiral Coaster');
  const [description, setDescription] = useState(
    existing?.description ?? 'A beginner-friendly pattern validated with the deterministic engine.',
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.difficulty ?? 'beginner');
  const [hookSizeMm, setHookSizeMm] = useState(String(existing?.hookSizeMm ?? 4));
  const [yarnWeight, setYarnWeight] = useState<CrochetPattern['yarnWeight']>(
    existing?.yarnWeight ?? 'worsted',
  );
  const [construction, setConstruction] = useState<ConstructionType>(
    existing?.parts[0]?.construction ?? 'spiral',
  );
  const [notation, setNotation] = useState(
    existing?.parts[0] ? serializeRowsToText(existing.parts[0].rows) : DEFAULT_NOTATION,
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const parseResult = useMemo(() => parsePatternText(notation), [notation]);

  const validationReport = useMemo(
    () =>
      validatePatternPart({
        id: 'part-1',
        name: 'Main Part',
        construction,
        rows: parseResult.rows,
      }),
    [construction, parseResult.rows],
  );

  const allIssues = useMemo(
    () => [...parseResult.issues, ...validationReport.issues],
    [parseResult.issues, validationReport.issues],
  );

  const isFullyValid =
    parseResult.issues.every((i) => i.severity !== 'error') &&
    validationReport.valid &&
    parseResult.rows.length > 0;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const now = new Date().toISOString();
      const candidate: CrochetPattern = {
        id: existing?.id ?? `pat-${Date.now()}`,
        title: title.trim() || 'Untitled Pattern',
        description: description.trim(),
        difficulty,
        hookSizeMm: Number(hookSizeMm) || 4,
        yarnWeight,
        schemaVersion: 1,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        parts: [
          {
            id: existing?.parts[0]?.id ?? 'part-1',
            name: 'Main Part',
            construction,
            colorHex: existing?.parts[0]?.colorHex ?? '#D99BA6',
            rows: parseResult.rows,
          },
        ],
      };
      const verified = CrochetPatternSchema.parse(candidate);
      return services.data.savePattern(verified);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['patterns'] });
      setFeedback(`Saved "${saved.title}" to Pattern Library (demo session memory — NOT AWS).`);
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Unable to save pattern.');
    },
  });

  const startProjectMutation = useMutation({
    mutationFn: async () => {
      const patternId = existing?.id ?? `pat-${Date.now()}`;
      return services.data.saveProject({
        id: `proj-${Date.now()}`,
        patternId,
        patternTitle: title.trim() || 'Untitled Pattern',
        status: 'in_progress',
        currentPartIndex: 0,
        currentRowIndex: 1,
        totalRows: Math.max(1, parseResult.rows.length),
        yarnLabel: `${yarnWeight} weight · ${hookSizeMm}mm hook`,
        notes: 'Started from Pattern Studio.',
        updatedAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/my-projects');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sage">Phase 2 Active</Badge>
            {isFullyValid ? (
              <Badge variant="sage" className="gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Valid Topology
              </Badge>
            ) : (
              <Badge variant="rose" className="gap-1">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Needs Fixes
              </Badge>
            )}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">Pattern Studio</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Create, edit, and deterministically validate crochet patterns using the shared stitch
            DSL.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Export Printable / PDF
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              const compiled = compileSectionToGraph(GOLDEN_TEDDY_BEAR_PATTERN.sections[0]!);
              useSimulatorStore.getState().setGraph(compiled);
              navigate('/3d-crochet-studio');
            }}
          >
            <Box className="h-4 w-4" aria-hidden="true" />
            Practise in 3D
          </Button>

          <Button
            variant="outline"
            disabled={!appConfig.demoMode || !isFullyValid || startProjectMutation.isPending}
            onClick={() => startProjectMutation.mutate()}
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            Start Project
          </Button>

          <Button
            disabled={!appConfig.demoMode || !isFullyValid || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save to Pattern Library
          </Button>
        </div>
      </div>

      {!appConfig.demoMode && (
        <div
          role="status"
          className="rounded-xl border border-charcoal/15 bg-lavender/40 px-4 py-3 text-sm text-charcoal"
        >
          Validation runs locally using <code>@crochet-studio/shared</code>. Saving to AWS DynamoDB
          is wired in Phase 7; set <code>VITE_DEMO_MODE=true</code> to save in demo session memory.
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-charcoal/15 bg-sage/50 px-4 py-3 text-sm text-charcoal"
        >
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pattern Metadata &amp; Notation</CardTitle>
            <CardDescription>
              Supported stitches: <code>ch</code>, <code>slst</code>, <code>mr</code>,{' '}
              <code>sc</code>, <code>hdc</code>, <code>dc</code>, <code>tr</code>,{' '}
              <code>inc</code>, <code>dec</code>, <code>blo</code>, <code>flo</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-charcoal sm:col-span-2">
                Title
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                />
              </label>

              <label className="block text-xs font-medium text-charcoal sm:col-span-2">
                Description
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                />
              </label>

              <label className="block text-xs font-medium text-charcoal">
                Difficulty
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-charcoal">
                Construction
                <select
                  value={construction}
                  onChange={(e) => setConstruction(e.target.value as ConstructionType)}
                  className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                >
                  <option value="spiral">Spiral</option>
                  <option value="round">Round</option>
                  <option value="flat">Flat</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-charcoal">
                Hook Size (mm)
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="25"
                  value={hookSizeMm}
                  onChange={(e) => setHookSizeMm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                />
              </label>

              <label className="block text-xs font-medium text-charcoal">
                Yarn Weight
                <select
                  value={yarnWeight}
                  onChange={(e) => setYarnWeight(e.target.value as CrochetPattern['yarnWeight'])}
                  className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                >
                  <option value="lace">Lace</option>
                  <option value="fingering">Fingering</option>
                  <option value="sport">Sport</option>
                  <option value="dk">DK</option>
                  <option value="worsted">Worsted</option>
                  <option value="bulky">Bulky</option>
                  <option value="super_bulky">Super Bulky</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-charcoal">
              Pattern Notation
              <textarea
                rows={10}
                value={notation}
                onChange={(e) => setNotation(e.target.value)}
                spellCheck={false}
                className="mt-1 w-full rounded-xl border border-charcoal/20 bg-ivory p-3 font-mono text-xs leading-relaxed text-charcoal"
                placeholder="Round 1: mr, sc 6 (6)"
              />
            </label>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Deterministic Validation Report</CardTitle>
              <CardDescription>
                {validationReport.totalStitches} total stitch(es) across{' '}
                {validationReport.rowSummaries.length} row(s)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {allIssues.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl bg-sage/50 px-3 py-2 text-sm text-charcoal">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  No syntax or stitch topology issues detected.
                </div>
              ) : (
                <ul className="space-y-2">
                  {allIssues.map((issue, idx) => (
                    <li
                      key={`${issue.code}-${idx}`}
                      className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs text-charcoal ${
                        issue.severity === 'error' ? 'bg-muted-pink/70' : 'bg-lavender/60'
                      }`}
                    >
                      {issue.severity === 'error' ? (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        <strong className="font-mono">{issue.code}</strong>
                        {issue.line ? ` (Line ${issue.line})` : ''}: {issue.message}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-charcoal/15 text-charcoal">
                      <th className="py-2 pr-2 font-semibold">Row</th>
                      <th className="py-2 pr-2 font-semibold">Consumes</th>
                      <th className="py-2 pr-2 font-semibold">Produces</th>
                      <th className="py-2 pr-2 font-semibold">Expected</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validationReport.rowSummaries.map((row) => (
                      <tr
                        key={`${row.partId}-${row.rowIndex}`}
                        className="border-b border-charcoal/10 last:border-0"
                      >
                        <td className="py-2 pr-2 font-medium">{row.label}</td>
                        <td className="py-2 pr-2">{row.consumed}</td>
                        <td className="py-2 pr-2">{row.produced}</td>
                        <td className="py-2 pr-2">{row.expected}</td>
                        <td className="py-2">
                          <Badge variant={row.isValid ? 'sage' : 'rose'}>
                            {row.isValid ? 'OK' : 'Check'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
