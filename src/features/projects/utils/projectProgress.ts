import type { MyTask } from '@/features/tasks/schemas/task.schema';
import {
  countsTowardQuantityAggregates,
  isQaSplitChildTask,
  isSplitChildTask,
} from '@/features/tasks/utils/creativePipeline';
import { parseTaskScoreName } from '@/features/tasks/utils/taskScoreName';
import type { Project } from '../schemas/project.schema';
import { isTaskForProject } from './projectTaskCount';

type ProjectLike = Pick<Project, 'id' | 'code' | 'name'>;

export interface ProjectDetailQuantityByType {
  /** Catalog base name (Slides, DA, QA, …). */
  name: string;
  quantity: number;
}

export interface ProjectDetailStats {
  taskCount: number;
  /** Sum of qty across all counting tasks on the detail table (every type). */
  totalQuantity: number;
  /** Per task-type qty for types present on the current task list. */
  quantityByType: ProjectDetailQuantityByType[];
  averageCompletionPercent: number;
}

export const getProjectTasks = (
  project: ProjectLike,
  tasks: MyTask[],
  allProjects: ProjectLike[],
): MyTask[] => tasks.filter((task) => isTaskForProject(project, task, allProjects));

const isSlidesTypeTaskName = (taskName: string): boolean =>
  parseTaskScoreName(taskName).baseName.trim().toLowerCase() === 'slides';

/** List-page totalSlides: Slides-type qty only — same as Tracker TOTAL numerator. */
export const computeProjectTotalSlides = (
  project: ProjectLike,
  tasks: MyTask[],
  allProjects: ProjectLike[],
): number =>
  getProjectTasks(project, tasks, allProjects)
    .filter(countsTowardQuantityAggregates)
    .filter((task) => isSlidesTypeTaskName(task.taskName))
    .reduce((sum, task) => sum + task.quantity, 0);

/** List-page %: quantity-weighted across all tasks. Detail uses an unweighted average of evaluated tasks. */
export const computeProjectCompletionPercent = (
  project: ProjectLike,
  tasks: MyTask[],
  allProjects: ProjectLike[],
): number => {
  const projectTasks = getProjectTasks(project, tasks, allProjects).filter(
    countsTowardQuantityAggregates,
  );
  const totalQuantity = projectTasks.reduce((sum, task) => sum + task.quantity, 0);
  if (totalQuantity === 0) return 0;

  const weightedSum = projectTasks.reduce(
    (sum, task) => sum + (task.completionPercent ?? 0) * task.quantity,
    0,
  );

  return Math.round(weightedSum / totalQuantity);
};

const taskTypeLabel = (taskName: string): string => {
  const base = parseTaskScoreName(taskName).baseName.trim();
  return base || taskName.trim() || '—';
};

/**
 * Catalog type for metric blocks.
 * Split children often use custom names (`Phần 1`); roll them up to the parent
 * type (`DA`, `Slides`) so summary cards match the task list. QA support
 * children keep their own QA bucket.
 */
const quantityTypeLabel = (task: MyTask, byId: Map<string, MyTask>): string => {
  if (isSplitChildTask(task) && !isQaSplitChildTask(task) && task.parentTaskId) {
    const parent = byId.get(task.parentTaskId);
    if (parent?.taskName) return taskTypeLabel(parent.taskName);
  }
  return taskTypeLabel(task.taskName);
};

/** Aggregate counting tasks by catalog base name; stable A–Z by name. */
export const aggregateQuantityByTaskType = (tasks: MyTask[]): ProjectDetailQuantityByType[] => {
  const byId = new Map(tasks.map((entry) => [entry.id, entry]));
  const byKey = new Map<string, { name: string; quantity: number }>();

  for (const task of tasks) {
    if (!countsTowardQuantityAggregates(task)) continue;
    const name = quantityTypeLabel(task, byId);
    const key = name.toLowerCase();
    const current = byKey.get(key);
    if (current) {
      current.quantity += task.quantity;
    } else {
      byKey.set(key, { name, quantity: task.quantity });
    }
  }

  return [...byKey.values()]
    .map((row) => ({ name: row.name, quantity: Math.round(row.quantity) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' }));
};

const fromProjectRecord = (
  project: Pick<Project, 'taskCount' | 'totalSlides' | 'completionPercent'>,
): ProjectDetailStats => ({
  taskCount: project.taskCount,
  // API totalSlides is Slides-type only; live task list replaces this when loaded.
  totalQuantity: project.totalSlides,
  quantityByType: [],
  averageCompletionPercent: Math.round(project.completionPercent),
});

/**
 * Stats for the project-detail summary:
 * - totalQuantity = every counting task on the table
 * - quantityByType = one block per task type present
 * - % = unweighted average among evaluated tasks
 */
export const computeProjectDetailStats = (tasks: MyTask[]): ProjectDetailStats => {
  const percents = tasks
    .map((task) => task.completionPercent)
    .filter((value): value is number => value != null);
  const quantityByType = aggregateQuantityByTaskType(tasks);
  const totalQuantity = quantityByType.reduce((sum, row) => sum + row.quantity, 0);

  return {
    taskCount: tasks.length,
    totalQuantity,
    quantityByType,
    averageCompletionPercent:
      percents.length === 0
        ? 0
        : Math.round(percents.reduce((sum, value) => sum + value, 0) / percents.length),
  };
};

/**
 * Prefer live task-table numbers when the full list is available.
 * Fall back to API aggregates while tasks are loading or scoped away.
 */
export const resolveProjectDetailStats = (
  project: Pick<Project, 'taskCount' | 'totalSlides' | 'completionPercent'>,
  tasks: MyTask[] | undefined,
): ProjectDetailStats => {
  if (tasks == null) return fromProjectRecord(project);
  return computeProjectDetailStats(tasks);
};
