import { describe, expect, it } from 'vitest';
import type { MyTask } from '@/features/tasks/schemas/task.schema';
import {
  aggregateQuantityByTaskType,
  computeProjectDetailStats,
  resolveProjectDetailStats,
} from './projectProgress';

const task = (overrides: Partial<MyTask>): MyTask =>
  ({
    id: 't1',
    taskCategory: 'project',
    taskCode: 'CODE',
    projectName: 'P',
    projectManager: { code: 'PM', name: 'PM' },
    taskName: 'Slides',
    level: 2,
    quantity: 10,
    date: '2026-09-06T00:00:00.000Z',
    description: '',
    staff: [],
    designThinking: 2,
    technical: 2,
    contentProcessing: 2,
    additionalFactors: '',
    pmEvaluation: '',
    pmNote: '',
    staffConfirmation: 'not_updated',
    staffNote: '',
    urgency: 'auto',
    ...overrides,
  }) as MyTask;

describe('computeProjectDetailStats', () => {
  it('sums all counting task types and groups by base name', () => {
    const stats = computeProjectDetailStats([
      task({ id: 's1', taskName: 'Slides', quantity: 20, completionPercent: 50 }),
      task({ id: 's2', taskName: 'Slides 2', quantity: 10, completionPercent: 100 }),
      task({ id: 'redo', taskName: 'Redo Slide', quantity: 10, completionPercent: 100 }),
      task({ id: 'd1', taskName: 'DA', quantity: 8, completionPercent: 0 }),
      task({ id: 'qa', taskName: 'QA', quantity: 5, completionPercent: 0 }),
    ]);

    expect(stats.taskCount).toBe(5);
    expect(stats.totalQuantity).toBe(53);
    expect(stats.quantityByType).toEqual([
      { name: 'DA', quantity: 8 },
      { name: 'QA', quantity: 5 },
      { name: 'Redo Slide', quantity: 10 },
      { name: 'Slides', quantity: 30 },
    ]);
    expect(stats.averageCompletionPercent).toBe(50);
  });

  it('skips missing completion values in the average', () => {
    const stats = computeProjectDetailStats([
      task({ id: 's1', completionPercent: 80 }),
      task({ id: 's2', completionPercent: null }),
    ]);

    expect(stats.averageCompletionPercent).toBe(80);
  });

  it('excludes declined and cancelled quantity from totals', () => {
    const stats = computeProjectDetailStats([
      task({ id: 's1', taskName: 'Slides', quantity: 20, completionPercent: 50 }),
      task({
        id: 'declined',
        taskName: 'Slides',
        quantity: 15,
        staffConfirmation: 'decline',
        completionPercent: 0,
      }),
      task({
        id: 'cancelled',
        taskName: 'DA',
        quantity: 9,
        staffConfirmation: 'cancelled',
        completionPercent: 0,
      }),
    ]);

    expect(stats.taskCount).toBe(3);
    expect(stats.totalQuantity).toBe(20);
    expect(stats.quantityByType).toEqual([{ name: 'Slides', quantity: 20 }]);
  });
});

describe('aggregateQuantityByTaskType', () => {
  it('merges Slides / Slides 2 under Slides', () => {
    expect(
      aggregateQuantityByTaskType([
        task({ id: 'a', taskName: 'Slides', quantity: 4 }),
        task({ id: 'b', taskName: 'Slides 3', quantity: 6 }),
      ]),
    ).toEqual([{ name: 'Slides', quantity: 10 }]);
  });

  it('rolls split children named Phần up to parent DA type', () => {
    expect(
      aggregateQuantityByTaskType([
        task({
          id: 'parent-da',
          taskName: 'DA',
          quantity: 2,
          pipelineStage: 'split',
        }),
        task({
          id: 'c1',
          taskName: 'Phần 1',
          quantity: 1,
          parentTaskId: 'parent-da',
          taskKind: 'split',
        }),
        task({
          id: 'c2',
          taskName: 'Phần 2',
          quantity: 1,
          parentTaskId: 'parent-da',
          taskKind: 'split',
        }),
        task({ id: 's1', taskName: 'Slides', quantity: 25 }),
        task({
          id: 'qa',
          taskName: 'QA',
          quantity: 3,
          parentTaskId: 'parent-da',
          taskKind: 'split',
        }),
      ]),
    ).toEqual([
      { name: 'DA', quantity: 2 },
      { name: 'QA', quantity: 3 },
      { name: 'Slides', quantity: 25 },
    ]);
  });
});

describe('resolveProjectDetailStats', () => {
  it('uses API aggregates until the task table is loaded', () => {
    expect(
      resolveProjectDetailStats(
        { taskCount: 12, totalSlides: 240, completionPercent: 61.4 },
        undefined,
      ),
    ).toEqual({
      taskCount: 12,
      totalQuantity: 240,
      quantityByType: [],
      averageCompletionPercent: 61,
    });
  });
});
