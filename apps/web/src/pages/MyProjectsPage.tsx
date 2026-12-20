import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CrochetProject, ProjectStatus } from '@crochet-studio/shared';
import { Box, CheckCircle2, Copy, Minus, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { appConfig } from '@/config/env';
import { services } from '@/services';

const STATUS_BADGE: Record<ProjectStatus, { label: string; variant: 'cream' | 'lavender' | 'sage' | 'rose' }> = {
  not_started: { label: 'Not started', variant: 'cream' },
  in_progress: { label: 'In progress', variant: 'lavender' },
  paused: { label: 'Paused', variant: 'rose' },
  completed: { label: 'Completed', variant: 'sage' },
};

export function MyProjectsPage(): React.JSX.Element {
  const queryClient = useQueryClient();

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => services.data.listProjects(),
    enabled: appConfig.demoMode,
  });

  const updateProjectMutation = useMutation({
    mutationFn: (project: CrochetProject) => services.data.saveProject(project),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const stepRow = (project: CrochetProject, delta: number): void => {
    const nextRow = Math.min(project.totalRows, Math.max(1, project.currentRowIndex + delta));
    const nextStatus: ProjectStatus =
      nextRow >= project.totalRows ? 'completed' : project.status === 'completed' ? 'in_progress' : project.status;
    updateProjectMutation.mutate({
      ...project,
      currentRowIndex: nextRow,
      status: nextStatus,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="sage">Phase 2 Active</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">My Projects</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Track active works-in-progress with row counters and yarn notes.
          </p>
        </div>

        <Button asChild variant="outline">
          <Link to="/pattern-library">Browse Pattern Library</Link>
        </Button>
      </div>

      {!appConfig.demoMode ? (
        <Card>
          <CardHeader>
            <CardTitle>AWS Persistence Pending (Phase 7)</CardTitle>
            <CardDescription>
              DynamoDB project tracking is not connected yet. Set{' '}
              <code>VITE_DEMO_MODE=true</code> to track local demo projects.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : isLoading ? (
        <p className="text-sm text-charcoal-muted">Loading projects…</p>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-charcoal-muted">
            No active projects yet. Start one from Pattern Library or Pattern Studio.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => {
            const pct = Math.round((project.currentRowIndex / Math.max(1, project.totalRows)) * 100);
            const badge = STATUS_BADGE[project.status];
            return (
              <Card key={project.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <span className="text-xs font-medium text-charcoal-muted">{pct}%</span>
                  </div>
                  <CardTitle className="mt-2">{project.patternTitle}</CardTitle>
                  <CardDescription>{project.yarnLabel || 'No yarn label set'}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-ivory border border-charcoal/10">
                    <div
                      className="h-full rounded-full bg-dusty-rose transition-all"
                      style={{ width: `${pct}%` }}
                      aria-label={`Progress: ${pct}%`}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-charcoal">
                      Row {project.currentRowIndex} of {project.totalRows}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label={`Previous row for ${project.patternTitle}`}
                        disabled={project.currentRowIndex <= 1 || updateProjectMutation.isPending}
                        onClick={() => stepRow(project, -1)}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        size="icon"
                        variant="secondary"
                        aria-label={`Next row for ${project.patternTitle}`}
                        disabled={
                          project.currentRowIndex >= project.totalRows ||
                          updateProjectMutation.isPending
                        }
                        onClick={() => stepRow(project, 1)}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {project.notes && (
                    <p className="rounded-xl bg-ivory px-3 py-2 text-xs text-charcoal-muted border border-charcoal/10">
                      {project.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="secondary">
                      <Link to="/3d-crochet-studio">
                        <Box className="h-3.5 w-3.5" aria-hidden="true" />
                        Open in 3D
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updateProjectMutation.isPending}
                      onClick={() =>
                        updateProjectMutation.mutate({
                          ...project,
                          id: `proj-copy-${Date.now()}`,
                          patternTitle: `${project.patternTitle} (Copy)`,
                          status: 'not_started',
                          currentRowIndex: 1,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/material-calculator">Estimate Yarn</Link>
                    </Button>
                  </div>

                  {project.status === 'completed' && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-charcoal">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      All rows completed!
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
