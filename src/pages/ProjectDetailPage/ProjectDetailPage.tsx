import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CreateTaskDrawer } from '@/features/tasks/components/CreateTaskDrawer/CreateTaskDrawer';
import { ProjectDetailView } from '@/features/projects/components/ProjectDetailView/ProjectDetailView';
import { useProject } from '@/features/projects/hooks/useProjectList';
import { usePermission } from '@/shared/hooks/usePermission';
import { useShellBreadcrumbTrail } from '@/shared/layout/ShellBreadcrumbContext';
import { buildProjectDetailBreadcrumb } from '@/shared/layout/utils/shellBreadcrumb';
import styles from './ProjectDetailPage.module.scss';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = usePermission();
  const { data: project } = useProject(id ?? '');
  const [createOpen, setCreateOpen] = useState(false);
  const canCreate = can('CREATE_TASK') && Boolean(project) && !project?.archivedAt;

  const crumbs = useMemo(() => buildProjectDetailBreadcrumb(project?.name), [project?.name]);
  useShellBreadcrumbTrail(crumbs);

  return (
    <div className={styles.page}>
      {id ? (
        <ProjectDetailView
          projectId={id}
          onCreateTask={canCreate ? () => setCreateOpen(true) : undefined}
        />
      ) : null}

      {canCreate && project ? (
        <CreateTaskDrawer
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          preset={{
            projectName: project.name,
            projectManager: project.pm,
            lockProject: true,
          }}
        />
      ) : null}
    </div>
  );
}
