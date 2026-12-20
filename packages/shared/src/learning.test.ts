import { describe, expect, it } from 'vitest';
import {
  computeLearningProgressPct,
  createEmptyLearningProgress,
  LESSONS,
  markLessonCompleted,
} from './learning.js';

describe('Learning Centre content and progress helpers', () => {
  it('provides at least 8 original lessons spanning beginner to advanced', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(8);
    const levels = new Set(LESSONS.map((l) => l.level));
    expect(levels.has('beginner')).toBe(true);
    expect(levels.has('intermediate')).toBe(true);
    expect(levels.has('advanced')).toBe(true);
  });

  it('updates learning progress idempotently and computes percentage', () => {
    let p = createEmptyLearningProgress();
    expect(computeLearningProgressPct(p)).toBe(0);

    p = markLessonCompleted(p, 'holding-hook-yarn', true);
    p = markLessonCompleted(p, 'holding-hook-yarn', true); // idempotent
    expect(p.completedLessonIds).toHaveLength(1);
    expect(p.quizScores['holding-hook-yarn']).toBe(true);

    p = markLessonCompleted(p, 'slip-knot', true);
    expect(computeLearningProgressPct(p)).toBe(25);
  });
});
