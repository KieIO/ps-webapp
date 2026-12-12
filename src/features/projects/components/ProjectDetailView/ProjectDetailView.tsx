import { useState } from 'react';
import { Alert, Tabs } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { ClientKnowledgePanel } from '@/features/client-notes/components/ClientKnowledgePanel/ClientKnowledgePanel';
import { ProjectOvertimeSection } from '@/features/overtime/components/ProjectOvertimeSection/ProjectOvertimeSection';
import { usePermission } from '@/shared/hooks/usePermission';
import { GlobalLoadingSpinner } from '@/shared/ui/GlobalLoadingSpinner/GlobalLoadingSpinner';
import { EditProjectModal } from '../EditProjectModal/EditProjectModal';
import { EvaluateProjectModal } from '../EvaluateProjectModal/EvaluateProjectModal';
import { UpdateProjectStatusModal } from '../UpdateProjectStatusModal/UpdateProjectStatusModal';
import { ProjectBriefTab } from '../ProjectBriefTab/ProjectBriefTab';
import { ProjectEvaluationTab } from '../ProjectEvaluationTab/ProjectEvaluationTab';
import { ProjectMembersPanel } from '../ProjectMembersPanel/ProjectMembersPanel';
import { ProjectMilestonesSection } from '../ProjectMilestonesSection/ProjectMilestonesSection';
import { ProjectSummaryCard } from '../ProjectSummaryCard/ProjectSummaryCard';
import { ProjectTasksTab } from '../ProjectTasksTab/ProjectTasksTab';
import { useArchiveProject, useUnarchiveProject } from '../../hooks/useArchiveProject';
import { useDeleteProject } from '../../hooks/useDeleteProject';
import { useProject } from '../../hooks/useProjectList';
import { useProjectTasks } from '../../hooks/useProjectTasks';
import styles from './ProjectDetailView.module.scss';

type ProjectDetailTabKey = 'tasks' | 'brief' | 'evaluation' | 'knowledge';

interface ProjectDetailViewProps {
  projectId: string;
  onCreateTask?: () => void;
}

export function ProjectDetailView({ projectId, onCreateTask }: ProjectDetailViewProps) {
  const navigate = useNavigate();
  const { can, role } = usePermission();
  const canRequestOt = can('REQUEST_OT');
  const showEvaluationTab = role !== ROLES.EMPLOYEE;
  const [editOpen, setEditOpen] = useState(false);
  const [evaluateOpen, setEvaluateOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ProjectDetailTabKey>('tasks');
  const { data: project, isLoading, isError } = useProject(projectId);
  const { data: taskList } = useProjectTasks(project?.name);
  const { mutate: deleteProject, isPending: isDeleting } = useDeleteProject();
  const { mutate: archiveProject, isPending: isArchiving } = useArchiveProject();
  const { mutate: unarchiveProject, isPending: isUnarchiving } = useUnarchiveProject();

  const handleDelete = () => {
    deleteProject(projectId, {
      onSuccess: () => {
        setEditOpen(false);
        navigate(ROUTES.PROJECTS);
      },
    });
  };

  const handleArchive = () => {
    archiveProject(projectId, {
      onSuccess: () => {
        setEditOpen(false);
        navigate(ROUTES.PROJECTS_ARCHIVED);
      },
    });
  };

  const handleUnarchive = () => {
    unarchiveProject(projectId, {
      onSuccess: () => {
        navigate(ROUTES.PROJECTS);
      },
    });
  };

  if (isLoading) {
    return <GlobalLoadingSpinner />;
  }

  if (isError || !project) {
    return (
      <Alert
        type="error"
        showIcon
        message="Unable to load project"
        description="The project may have been removed or you may not have access."
      />
    );
  }

  const taskCount = taskList?.items?.length ?? project.taskCount ?? 0;
  const resolvedTab: ProjectDetailTabKey =
    activeTab === 'evaluation' && !showEvaluationTab ? 'tasks' : activeTab;

  return (
    <>
      <div className={styles.summary}>
        <ProjectSummaryCard
          project={project}
          onEdit={() => setEditOpen(true)}
          onEvaluate={() => setEvaluateOpen(true)}
          onUpdateStatus={() => setStatusOpen(true)}
          onArchive={handleArchive}
          onUnarchive={handleUnarchive}
          onDelete={handleDelete}
          onCreateTask={onCreateTask}
          isDeleting={isDeleting}
          isArchiving={isArchiving}
          isUnarchiving={isUnarchiving}
        />
      </div>

      <div className={styles.body}>
        <div className={styles.main}>
          <div className={styles.tabsCard}>
            <Tabs
              activeKey={resolvedTab}
              onChange={(key) => setActiveTab(key as ProjectDetailTabKey)}
              destroyOnHidden
              items={[
                {
                  key: 'tasks',
                  label: `Tasks · ${taskCount}`,
                  children: <ProjectTasksTab project={project} />,
                },
                {
                  key: 'brief',
                  label: 'Brief',
                  children: <ProjectBriefTab project={project} />,
                },
                ...(showEvaluationTab
                  ? [
                      {
                        key: 'evaluation',
                        label: 'Evaluation',
                        children: <ProjectEvaluationTab project={project} />,
                      },
                    ]
                  : []),
                {
                  key: 'knowledge',
                  label: 'Client knowledge',
                  children: project.clientId ? (
                    <ClientKnowledgePanel
                      clientId={project.clientId}
                      clientName={project.client?.name}
                      defaultRelatedProjectId={project.id}
                      showOpenClientLink
                    />
                  ) : (
                    <Alert
                      type="info"
                      showIcon
                      message="No client linked"
                      description="Link a client to this project to use Client knowledge."
                    />
                  ),
                },
              ]}
            />
          </div>
        </div>

        <div className={styles.side}>
          <ProjectMembersPanel members={project.members ?? []} pm={project.pm} />
          {canRequestOt ? <ProjectOvertimeSection projectId={project.id} /> : null}
          <ProjectMilestonesSection milestones={project.milestones} />
        </div>
      </div>

      <EditProjectModal open={editOpen} project={project} onClose={() => setEditOpen(false)} />
      <EvaluateProjectModal
        open={evaluateOpen}
        project={project}
        onClose={() => setEvaluateOpen(false)}
        onSuccess={() => setActiveTab('evaluation')}
      />
      <UpdateProjectStatusModal
        open={statusOpen}
        project={project}
        onClose={() => setStatusOpen(false)}
      />
    </>
  );
}
