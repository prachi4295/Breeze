import * as React from 'react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  addIncrease,
  addRow,
  computeLearningProgressPct,
  COURSES,
  createEmptyLearningProgress,
  LESSONS,
  markLessonCompleted,
  startChain,
  startMagicRing,
  type Lesson,
  type LessonProgress,
} from '@crochet-studio/shared';
import { Box, CheckCircle2, Circle } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ProgressBar,
} from '@/components/common';
import { useSimulatorStore } from '@/features/crochet-simulator/simulatorStore';
import { useToastStore } from '@/stores/toastStore';

const MiniSimulatorScene = lazy(() =>
  import('@/features/crochet-simulator/CrochetSimulatorScene').then((m) => ({
    default: m.CrochetSimulatorScene,
  })),
);

const PROGRESS_KEY = 'crochet-studio:learning-progress';

function loadProgress(): LessonProgress {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyLearningProgress();
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createEmptyLearningProgress();
    return JSON.parse(raw) as LessonProgress;
  } catch {
    return createEmptyLearningProgress();
  }
}

function buildLessonGraph(kind: NonNullable<Lesson['previewStitch']>) {
  if (kind === 'chain') return startChain(8, '#D99BA6');
  if (kind === 'single_crochet') return addRow(startChain(6, '#C7D4C0'), 'single_crochet', { colour: '#D99BA6' });
  if (kind === 'double_crochet') return addRow(startChain(6, '#C7D4C0'), 'double_crochet', { colour: '#DCD4EF' });
  if (kind === 'magic_ring') return startMagicRing(6, 'spiral', '#EBC6CC');
  const r = addRow(startChain(6, '#C7D4C0'), 'single_crochet', { colour: '#D99BA6' });
  return addIncrease(r, 1);
}

export function LearningCentrePage(): React.JSX.Element {
  const [levelFilter, setLevelFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [activeLessonId, setActiveLessonId] = useState<string>(LESSONS[0]!.id);
  const [progress, setProgress] = useState<LessonProgress>(() => loadProgress());
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showMini3D, setShowMini3D] = useState(false);
  const pushToast = useToastStore((s) => s.push);

  const visibleLessons = useMemo(
    () => (levelFilter === 'all' ? LESSONS : LESSONS.filter((l) => l.level === levelFilter)),
    [levelFilter],
  );
  const activeLesson = LESSONS.find((l) => l.id === activeLessonId) ?? LESSONS[0]!;
  const progressPct = computeLearningProgressPct(progress);
  const isCompleted = progress.completedLessonIds.includes(activeLesson.id);

  useEffect(() => {
    if (showMini3D && activeLesson.previewStitch) {
      useSimulatorStore.getState().setGraph(buildLessonGraph(activeLesson.previewStitch));
    }
  }, [showMini3D, activeLesson.previewStitch]);

  const persistProgress = (next: LessonProgress): void => {
    setProgress(next);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    }
  };

  const handleComplete = (passed?: boolean): void => {
    const next = markLessonCompleted(progress, activeLesson.id, passed);
    persistProgress(next);
    pushToast({
      title: 'Lesson progress saved (local)',
      description: 'DynamoDB sync activates when crochet-studio-dev is deployed.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sage">Original Lessons (8)</Badge>
            <Badge variant="lavender">
              {progress.completedLessonIds.length} / {LESSONS.length} completed
            </Badge>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">Learning Centre</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Original step-by-step courses with diagrams, embedded 3D stitch previews, and quizzes.
          </p>
        </div>
        <div className="w-56">
          <ProgressBar value={progressPct} label="Overall progress" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by skill level">
        {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
          <Button
            key={lvl}
            size="sm"
            variant={levelFilter === lvl ? 'default' : 'outline'}
            aria-pressed={levelFilter === lvl}
            onClick={() => setLevelFilter(lvl)}
            className="capitalize"
          >
            {lvl}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Course / Lesson List */}
        <div className="space-y-4">
          {COURSES.map((course) => {
            const lessonsInCourse = visibleLessons.filter((l) => l.courseId === course.id);
            if (lessonsInCourse.length === 0) return null;
            return (
              <Card key={course.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{course.title}</CardTitle>
                  <CardDescription>{course.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  {lessonsInCourse.map((lesson) => {
                    const done = progress.completedLessonIds.includes(lesson.id);
                    const selected = lesson.id === activeLesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setActiveLessonId(lesson.id);
                          setSelectedAnswer(null);
                          setShowMini3D(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'border-charcoal bg-muted-pink/60 font-semibold text-charcoal'
                            : 'border-charcoal/10 bg-ivory text-charcoal hover:bg-cream'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          {lesson.title}
                        </span>
                        <span className="text-[10px] text-charcoal-muted">
                          {lesson.durationMinutes}m
                        </span>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Active Lesson Detail */}
        <Card className="lg:col-span-2 bg-cream/70">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="lavender" className="capitalize">
                {activeLesson.level}
              </Badge>
              <Badge variant="cream">{activeLesson.durationMinutes} min</Badge>
              {isCompleted && <Badge variant="sage">Completed</Badge>}
            </div>
            <CardTitle className="mt-2 font-display text-2xl">{activeLesson.title}</CardTitle>
            <CardDescription className="text-charcoal">{activeLesson.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ol className="list-decimal space-y-2 pl-5 text-sm text-charcoal">
              {activeLesson.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>

            {activeLesson.previewStitch && (
              <div className="space-y-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowMini3D((prev) => !prev)}
                >
                  <Box className="h-4 w-4" aria-hidden="true" />
                  {showMini3D ? 'Hide 3D Stitch Preview' : 'Launch Mini 3D Stitch Preview'}
                </Button>
                {showMini3D && (
                  <div className="h-64 overflow-hidden rounded-2xl border border-charcoal/12 bg-cream">
                    <Suspense
                      fallback={
                        <div className="flex h-full items-center justify-center text-xs text-charcoal-muted">
                          Loading 3D stitch preview…
                        </div>
                      }
                    >
                      <MiniSimulatorScene />
                    </Suspense>
                  </div>
                )}
              </div>
            )}

            {/* Quick Quiz */}
            <div className="space-y-3 rounded-2xl border border-charcoal/12 bg-ivory p-4">
              <h3 className="text-sm font-semibold text-charcoal">Quick Check</h3>
              <p className="text-xs text-charcoal">{activeLesson.quiz.question}</p>
              <div className="space-y-1.5">
                {activeLesson.quiz.options.map((option, idx) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setSelectedAnswer(idx);
                      if (idx === activeLesson.quiz.correctIndex) {
                        handleComplete(true);
                      }
                    }}
                    className={`w-full rounded-xl border px-3 py-2 text-left text-xs cursor-pointer ${
                      selectedAnswer === idx
                        ? idx === activeLesson.quiz.correctIndex
                          ? 'border-charcoal bg-sage/60 text-charcoal font-medium'
                          : 'border-charcoal bg-muted-pink/60 text-charcoal'
                        : 'border-charcoal/15 bg-cream/40 text-charcoal hover:bg-cream'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {selectedAnswer !== null && (
                <p className="text-xs text-charcoal-muted">
                  {selectedAnswer === activeLesson.quiz.correctIndex ? 'Correct! ' : 'Not quite — '}
                  {activeLesson.quiz.explanation}
                </p>
              )}
            </div>

            <Button onClick={() => handleComplete(undefined)}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isCompleted ? 'Completed' : 'Mark Lesson Complete'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
