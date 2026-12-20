import * as React from 'react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { validatePattern, type CrochetPattern } from '@crochet-studio/shared';
import { CheckCircle2, Copy, Edit3, FolderPlus, Plus, Trash2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { appConfig } from '@/config/env';
import { services } from '@/services';

export function PatternLibraryPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: patterns = [], isLoading } = useQuery({
    queryKey: ['patterns'],
    queryFn: () => services.data.listPatterns(),
    enabled: appConfig.demoMode,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => services.data.deletePattern(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['patterns'] });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (pattern: CrochetPattern) => {
      const now = new Date().toISOString();
      return services.data.savePattern({
        ...structuredClone(pattern),
        id: `pat-copy-${Date.now()}`,
        title: `${pattern.title} (Copy)`,
        createdAt: now,
        updatedAt: now,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['patterns'] });
    },
  });

  const startProjectMutation = useMutation({
    mutationFn: (pattern: CrochetPattern) =>
      services.data.saveProject({
        id: `proj-${Date.now()}`,
        patternId: pattern.id,
        patternTitle: pattern.title,
        status: 'in_progress',
        currentPartIndex: 0,
        currentRowIndex: 1,
        totalRows: Math.max(1, pattern.parts.reduce((sum, part) => sum + part.rows.length, 0)),
        yarnLabel: `${pattern.yarnWeight} weight · ${pattern.hookSizeMm}mm hook`,
        notes: 'Started from Pattern Library.',
        updatedAt: new Date().toISOString(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/my-projects');
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patterns.filter((pattern) => {
      const matchesDifficulty =
        difficultyFilter === 'all' || pattern.difficulty === difficultyFilter;
      const matchesSearch =
        !q ||
        pattern.title.toLowerCase().includes(q) ||
        pattern.description.toLowerCase().includes(q);
      return matchesDifficulty && matchesSearch;
    });
  }, [patterns, search, difficultyFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="sage">Phase 2 Active</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">Pattern Library</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Browse, filter, edit, and validate saved crochet patterns.
          </p>
        </div>

        <Button asChild>
          <Link to="/pattern-studio">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Pattern in Pattern Studio
          </Link>
        </Button>
      </div>

      {!appConfig.demoMode ? (
        <Card>
          <CardHeader>
            <CardTitle>AWS Persistence Pending (Phase 7)</CardTitle>
            <CardDescription>
              DynamoDB pattern storage is not connected yet. Set{' '}
              <code>VITE_DEMO_MODE=true</code> to browse local dev fixture patterns.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              aria-label="Search patterns"
              placeholder="Search patterns by title or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-[240px] flex-1 rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
            />
            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
            >
              <option value="all">All difficulties</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          {isLoading ? (
            <p className="text-sm text-charcoal-muted">Loading patterns…</p>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-charcoal-muted">
                No matching patterns found. Create one in Pattern Studio.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((pattern) => {
                const report = validatePattern(pattern);
                return (
                  <Card key={pattern.id} className="flex flex-col">
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="cream">{pattern.difficulty}</Badge>
                        {report.valid ? (
                          <Badge variant="sage" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Valid
                          </Badge>
                        ) : (
                          <Badge variant="rose" className="gap-1">
                            <XCircle className="h-3 w-3" aria-hidden="true" />
                            {report.errorCount} error(s)
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="mt-2">{pattern.title}</CardTitle>
                      <CardDescription>{pattern.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto space-y-4">
                      <div className="text-xs text-charcoal-muted">
                        {pattern.hookSizeMm}mm hook · {pattern.yarnWeight} ·{' '}
                        {report.rowSummaries.length} row(s) · {report.totalStitches} stitch(es)
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" variant="secondary">
                          <Link to={`/pattern-studio?patternId=${encodeURIComponent(pattern.id)}`}>
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={duplicateMutation.isPending}
                          onClick={() => duplicateMutation.mutate(pattern)}
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Duplicate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={startProjectMutation.isPending}
                          onClick={() => startProjectMutation.mutate(pattern)}
                        >
                          <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Start Project
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${pattern.title}`}
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(pattern.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
