import { useRef, useState } from 'react';
import { Button, Space } from 'antd';
import { DownloadOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { CreateProjectModal } from '@/features/projects/components/CreateProjectModal/CreateProjectModal';
import {
  ProjectsList,
  type ProjectsListExportHandle,
} from '@/features/projects/components/ProjectsList/ProjectsList';
import { PROJECT_FILTER_LABELS } from '@/features/projects/constants';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import styles from './ProjectsPage.module.scss';

export default function ProjectsPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const exportHandleRef = useRef<ProjectsListExportHandle | null>(null);
  const { can } = usePermission();
  const role = useAppSelector((state) => state.auth.user?.role);
  // Temporary: hide create on /projects for Admin (Head still creates).
  const canCreate = can('CREATE_PROJECT') && role !== ROLES.ADMIN;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Projects"
        subtitle="Track progress, volume, and evaluation for each project"
        actions={
          <Space size={8}>
            <Link to={ROUTES.PROJECTS_ARCHIVED}>
              <Button icon={<InboxOutlined />} className={styles.archiveButton}>
                Archived
              </Button>
            </Link>
            {canCreate ? (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                className={styles.createButton}
                onClick={() => setCreateOpen(true)}
              >
                Create project
              </Button>
            ) : null}
            <Button
              icon={<DownloadOutlined />}
              className={styles.exportButton}
              onClick={() => exportHandleRef.current?.exportToCsv()}
            >
              {PROJECT_FILTER_LABELS.export}
            </Button>
          </Space>
        }
      />
      <ProjectsList cardClassName={styles.listCard} exportHandleRef={exportHandleRef} />
      {canCreate ? (
        <CreateProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
      ) : null}
    </div>
  );
}
