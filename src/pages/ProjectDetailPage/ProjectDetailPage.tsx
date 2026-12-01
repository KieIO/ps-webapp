import { useState } from 'react';
import { Button } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { CreateTaskDrawer } from '@/features/tasks/components/CreateTaskDrawer/CreateTaskDrawer';
import { ProjectDetailView } from '@/features/projects/components/ProjectDetailView/ProjectDetailView';
import { useProject } from '@/features/projects/hooks/useProjectList';
import { usePermission } from '@/shared/hooks/usePermission';
import styles from './ProjectDetailPage.module.scss';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { can } = usePermission();
  const { data: project } = useProject(id ?? '');
  const [createOpen, setCreateOpen] = useState(false);
  const canCreate = can('CREATE_TASK') && Boolean(project) && !project?.archivedAt;

  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          className={styles.backBtn}
          onClick={() => navigate(ROUTES.PROJECTS)}
        >
          Back to projects
        </Button>
      </div>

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
