import { isCreateTaskPmLockedToSelf } from './createTaskPmOptions';

type CreateTaskUser = { id?: string; name?: string; role?: string } | null | undefined;

type CreateTaskCatalogProject = {
  name: string;
};

/**
 * Create-task project name picker.
 *
 * PM: catalog projects only. The projects list API is already PM-scoped (same as
 * /projects), so we must not merge historic task names — those can leak other
 * PMs' projects when project-options is fetched with scope=all.
 * Admin and other roles keep catalog + historic names.
 */
export const projectNamesForCreateTask = ({
  user,
  catalogProjects,
  historicNames = [],
}: {
  user: CreateTaskUser;
  catalogProjects: readonly CreateTaskCatalogProject[];
  historicNames?: readonly string[];
}): string[] => {
  const names = new Set<string>();

  for (const project of catalogProjects) {
    if (project.name.trim()) names.add(project.name);
  }

  if (!isCreateTaskPmLockedToSelf(user?.role)) {
    for (const name of historicNames) {
      if (name.trim()) names.add(name);
    }
  }

  return [...names].sort((a, b) => a.localeCompare(b));
};
