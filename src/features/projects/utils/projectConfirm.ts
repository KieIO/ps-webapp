import type { Project } from '../schemas/project.schema';

/** Figma delete-project confirm body — task count + archive hint. */
export const deleteProjectConfirmDescription = (project: Pick<Project, 'taskCount'>): string => {
  const taskCount = project.taskCount ?? 0;
  return `This project, its ${taskCount} task(s), and evaluation history will be permanently deleted. This cannot be undone. To hide it from the list only, archive the project.`;
};
