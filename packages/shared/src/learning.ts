import { z } from 'zod';
import { DifficultySchema } from './pattern.js';

/**
 * Original Learning Centre course & lesson content (no copied tutorials, no third-party video).
 * Pure TypeScript shared by frontend and backend progress validation.
 */

export const QuizQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(z.string()).min(2),
  correctIndex: z.number().int().nonnegative(),
  explanation: z.string(),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const LessonSchema = z.object({
  id: z.string(),
  courseId: z.string(),
  title: z.string(),
  level: DifficultySchema,
  durationMinutes: z.number().int().positive(),
  summary: z.string(),
  steps: z.array(z.string()).min(1),
  /** Optional 3D simulator stitch preset key to embed the real crochet engine. */
  previewStitch: z
    .enum(['chain', 'single_crochet', 'double_crochet', 'magic_ring', 'increase_decrease'])
    .optional(),
  quiz: QuizQuestionSchema,
});
export type Lesson = z.infer<typeof LessonSchema>;

export interface Course {
  id: string;
  title: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
}

export const COURSES: readonly Course[] = [
  {
    id: 'foundations',
    title: 'Foundations of Crochet',
    description: 'Grip, tension, slip knots, foundation chains, and your first stitches.',
    level: 'beginner',
  },
  {
    id: 'shaping',
    title: 'Height, Rounds & Shaping',
    description: 'Tall stitches, magic rings, increases, and decreases for 3D forms.',
    level: 'intermediate',
  },
  {
    id: 'patterns',
    title: 'Confident Pattern Reading',
    description: 'Decode repeats, stitch counts, and multi-section assembly notes.',
    level: 'advanced',
  },
];

export const LESSONS: readonly Lesson[] = [
  {
    id: 'holding-hook-yarn',
    courseId: 'foundations',
    title: 'Holding Hook and Yarn',
    level: 'beginner',
    durationMinutes: 5,
    summary: 'Find a relaxed pencil or knife grip and build steady tension with your yarn hand.',
    steps: [
      'Hold the hook lightly in your dominant hand—either like a pencil or like a butter knife.',
      'Drape the working yarn over your non-dominant index finger so it glides smoothly.',
      'Pinch the fabric gently between your thumb and middle finger right below the active loop.',
      'Keep shoulders relaxed; even tension comes from steady finger distance, not tight pulling.',
    ],
    quiz: {
      id: 'q-grip',
      question: 'What creates the most consistent crochet tension?',
      options: [
        'Pulling the yarn as tightly as possible after every stitch',
        'A relaxed grip with steady yarn flow over your index finger',
        'Using the largest hook in your kit',
      ],
      correctIndex: 1,
      explanation: 'Relaxed, steady yarn flow produces even loops and prevents hand fatigue.',
    },
  },
  {
    id: 'slip-knot',
    courseId: 'foundations',
    title: 'Slip Knot',
    level: 'beginner',
    durationMinutes: 3,
    summary: 'Form an adjustable starting loop that slides cleanly onto your hook.',
    steps: [
      'Leave a 12–15 cm tail and fold the yarn into a loop with the working yarn behind.',
      'Reach through the loop and pull a small bight of the working yarn forward.',
      'Slip that new loop onto your hook shaft and gently tug both ends to snug it.',
      'Check that the loop slides freely up and down the hook without choking it.',
    ],
    quiz: {
      id: 'q-slip',
      question: 'How tight should a slip knot be on the hook?',
      options: [
        'Locked so it cannot move',
        'Snug enough to hold shape yet able to slide smoothly',
        'Loose enough to fall off the tip immediately',
      ],
      correctIndex: 1,
      explanation: 'If the loop cannot slide, working your first chain will be difficult.',
    },
  },
  {
    id: 'chain',
    courseId: 'foundations',
    title: 'Chain (ch)',
    level: 'beginner',
    durationMinutes: 6,
    summary: 'Create a flexible foundation row of interlocking V-shaped loops.',
    steps: [
      'With a slip knot on the hook, yarn over (bring yarn from back to front over the hook).',
      'Catch the yarn in the hook throat and draw it through the loop on the hook.',
      'Move your pinch up to the newly formed chain to keep each loop uniform.',
      'Count each front-facing V as one chain; do not count the loop still on the hook.',
    ],
    previewStitch: 'chain',
    quiz: {
      id: 'q-ch',
      question: 'When counting foundation chains, which loop is excluded?',
      options: ['The first chain near the tail', 'The active loop on the hook', 'The middle chain'],
      correctIndex: 1,
      explanation: 'The working loop on the hook is never counted as a finished chain stitch.',
    },
  },
  {
    id: 'single-crochet',
    courseId: 'foundations',
    title: 'Single Crochet (sc)',
    level: 'beginner',
    durationMinutes: 8,
    summary: 'Build dense, durable fabric ideal for coasters, bags, and amigurumi.',
    steps: [
      'Insert your hook into the target stitch under both top loops.',
      'Yarn over and pull up a loop (2 loops now rest on the hook).',
      'Yarn over again and draw smoothly through both loops on the hook.',
      'One single crochet is complete; its height is roughly 2 yarn-diameter units.',
    ],
    previewStitch: 'single_crochet',
    quiz: {
      id: 'q-sc',
      question: 'How many loops are on the hook right before the final yarn-over of an sc?',
      options: ['1 loop', '2 loops', '4 loops'],
      correctIndex: 1,
      explanation: 'After pulling up a loop through the stitch, 2 loops sit on the hook.',
    },
  },
  {
    id: 'double-crochet',
    courseId: 'shaping',
    title: 'Double Crochet (dc)',
    level: 'intermediate',
    durationMinutes: 9,
    summary: 'Work a tall, airy stitch roughly twice the height of single crochet.',
    steps: [
      'Yarn over once before inserting the hook into the stitch.',
      'Pull up a loop (3 loops on the hook).',
      'Yarn over and pull through the first 2 loops (2 loops remain).',
      'Yarn over again and pull through the last 2 loops to finish the post.',
    ],
    previewStitch: 'double_crochet',
    quiz: {
      id: 'q-dc',
      question: 'How many pairs of loops do you close to finish a double crochet?',
      options: ['1 pair', '2 pairs', '3 pairs'],
      correctIndex: 1,
      explanation: 'A dc closes two loops, then closes the remaining two loops.',
    },
  },
  {
    id: 'magic-ring',
    courseId: 'shaping',
    title: 'Magic Ring (mr)',
    level: 'intermediate',
    durationMinutes: 8,
    summary: 'Start amigurumi and spirals with a tightly closed center hole.',
    steps: [
      'Wrap yarn around two fingers to form an X loop, keeping the tail to the front.',
      'Insert the hook under the first strand, grab the working yarn, and pull up a loop.',
      'Chain 1 to secure the ring without cinching it yet.',
      'Work all Round 1 stitches into the ring over both the ring loop and tail, then pull the tail closed.',
    ],
    previewStitch: 'magic_ring',
    quiz: {
      id: 'q-mr',
      question: 'Why use a magic ring instead of chaining into a circle?',
      options: [
        'It closes the center hole completely',
        'It makes the yarn change colour automatically',
        'It eliminates the need for a hook',
      ],
      correctIndex: 0,
      explanation: 'Pulling the tail cinches the adjustable ring shut so stuffing cannot peek out.',
    },
  },
  {
    id: 'increases-decreases',
    courseId: 'shaping',
    title: 'Increases & Decreases (inc / dec)',
    level: 'intermediate',
    durationMinutes: 10,
    summary: 'Add or subtract stitches cleanly to sculpt flat circles, cones, and spheres.',
    steps: [
      'Increase (inc): work two single crochet stitches into the exact same loop (+1 net stitch).',
      'Decrease (dec / sc2tog): draw up a loop in the first stitch, draw up a loop in the next stitch (3 loops on hook), yarn over and pull through all 3 (-1 net stitch).',
      'Evenly space increases and decreases around the round to prevent corners or rippling.',
    ],
    previewStitch: 'increase_decrease',
    quiz: {
      id: 'q-inc-dec',
      question: 'What is the net stitch-count change of one increase (inc)?',
      options: ['-1 stitch', '0 stitches', '+1 stitch'],
      correctIndex: 2,
      explanation: 'An increase consumes 1 loop and produces 2, yielding a net change of +1.',
    },
  },
  {
    id: 'reading-patterns',
    courseId: 'patterns',
    title: 'Reading a Pattern',
    level: 'advanced',
    durationMinutes: 10,
    summary: 'Decode standard abbreviations, parenthetical repeats, and end-of-round counts.',
    steps: [
      'Read the metadata first: hook size, yarn weight, gauge, and required materials.',
      'Treat parentheses like math: "(sc, inc) x 6 [18]" repeats the pair 6 times to finish with 18 stitches.',
      'Compare your actual stitch count with the bracketed total [N] after every round before moving on.',
      'Use colour tags and assembly notes to plan yarn joins across multi-section patterns.',
    ],
    quiz: {
      id: 'q-read',
      question: 'In "R3: (sc, inc) x 6 [18]", how many stitches must you have after Round 3?',
      options: ['6 stitches', '12 stitches', '18 stitches'],
      correctIndex: 2,
      explanation: 'Each (sc, inc) produces 3 stitches; repeated 6 times gives 18 stitches.',
    },
  },
];

export const LessonProgressSchema = z.object({
  completedLessonIds: z.array(z.string()),
  quizScores: z.record(z.string(), z.boolean()),
  updatedAt: z.string().datetime(),
});
export type LessonProgress = z.infer<typeof LessonProgressSchema>;

export function createEmptyLearningProgress(): LessonProgress {
  return {
    completedLessonIds: [],
    quizScores: {},
    updatedAt: new Date().toISOString(),
  };
}

export function markLessonCompleted(
  progress: LessonProgress,
  lessonId: string,
  quizPassed?: boolean,
): LessonProgress {
  const exists = progress.completedLessonIds.includes(lessonId);
  const completedLessonIds = exists
    ? progress.completedLessonIds
    : [...progress.completedLessonIds, lessonId];
  const quizScores =
    quizPassed === undefined
      ? progress.quizScores
      : { ...progress.quizScores, [lessonId]: quizPassed };
  return {
    completedLessonIds,
    quizScores,
    updatedAt: new Date().toISOString(),
  };
}

export function computeLearningProgressPct(progress: LessonProgress): number {
  if (LESSONS.length === 0) return 0;
  return Math.round((progress.completedLessonIds.length / LESSONS.length) * 100);
}
