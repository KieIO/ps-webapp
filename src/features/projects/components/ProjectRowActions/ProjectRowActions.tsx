import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  InboxOutlined,
  RollbackOutlined,
  StarOutlined,
  SyncOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import {
  RowOverflowMenu,
  type RowOverflowMenuItem,
} from '@/shared/ui/RowOverflowMenu/RowOverflowMenu';
import type { Project } from '../../schemas/project.schema';

export type ProjectRowActionsProps = {
  project: Project;
  busyProjectId: string | null;
  showEdit: boolean;
  showEvaluate: boolean;
  showAssign: boolean;
  showUpdateStatus: boolean;
  showArchive: boolean;
  showUnarchive: boolean;
  showDelete: boolean;
  archiveConfirmDescription: string;
  deleteConfirmDescription: string;
  onEdit?: (project: Project) => void;
  onEvaluate?: (project: Project) => void;
  onAssign?: (project: Project) => void;
  onUpdateStatus?: (project: Project) => void;
  onArchive?: (project: Project) => void;
  onUnarchive?: (project: Project) => void;
  onDelete?: (project: Project) => void;
};

export function ProjectRowActions({
  project,
  busyProjectId,
  showEdit,
  showEvaluate,
  showAssign,
  showUpdateStatus,
  showArchive,
  showUnarchive,
  showDelete,
  archiveConfirmDescription,
  deleteConfirmDescription,
  onEdit,
  onEvaluate,
  onAssign,
  onUpdateStatus,
  onArchive,
  onUnarchive,
  onDelete,
}: ProjectRowActionsProps) {
  const navigate = useNavigate();
  const isBusy = busyProjectId != null;
  const isThisBusy = busyProjectId === project.id;
  const disabled = isBusy && !isThisBusy;

  const confirmArchive = useCallback(() => {
    if (!onArchive) return;
    openConfirmModal({
      title: `Archive project ${project.name}?`,
      content: archiveConfirmDescription,
      okText: 'Archive',
      cancelText: 'Cancel',
      tone: 'default',
      onOk: () => onArchive(project),
    });
  }, [archiveConfirmDescription, onArchive, project]);

  const confirmUnarchive = useCallback(() => {
    if (!onUnarchive) return;
    openConfirmModal({
      title: `Restore project ${project.name}?`,
      content: 'The project will return to the active list.',
      okText: 'Restore',
      cancelText: 'Cancel',
      tone: 'default',
      onOk: () => onUnarchive(project),
    });
  }, [onUnarchive, project]);

  const confirmDelete = useCallback(() => {
    if (!onDelete) return;
    openConfirmModal({
      title: `Delete project ${project.name}?`,
      content: deleteConfirmDescription,
      okText: 'Delete project',
      cancelText: 'Cancel',
      tone: 'danger',
      onOk: () => onDelete(project),
    });
  }, [deleteConfirmDescription, onDelete, project]);

  const items: RowOverflowMenuItem[] = [
    {
      key: 'view',
      label: 'View details',
      ariaLabel: `View details ${project.name}`,
      icon: <EyeOutlined />,
      onClick: () => navigate(`/projects/${project.id}`),
    },
  ];

  if (showEdit && onEdit) {
    items.push({
      key: 'edit',
      label: 'Edit',
      ariaLabel: `Edit ${project.name}`,
      icon: <EditOutlined />,
      onClick: () => onEdit(project),
    });
  }
  if (showAssign && onAssign) {
    items.push({
      key: 'assign',
      label: 'Giao task',
      ariaLabel: `Assign staff for ${project.name}`,
      icon: <UserAddOutlined />,
      onClick: () => onAssign(project),
    });
  }
  if (showEvaluate && onEvaluate) {
    items.push({
      key: 'evaluate',
      label: 'Evaluate project',
      ariaLabel: `Evaluate ${project.name}`,
      icon: <StarOutlined />,
      onClick: () => onEvaluate(project),
    });
  }
  if (showUpdateStatus && onUpdateStatus) {
    items.push({
      key: 'status',
      label: 'Update status',
      ariaLabel: `Update status for ${project.name}`,
      icon: <SyncOutlined />,
      onClick: () => onUpdateStatus(project),
    });
  }

  const destructiveItems: RowOverflowMenuItem[] = [];
  if (showArchive && onArchive) {
    destructiveItems.push({
      key: 'archive',
      label: 'Archive',
      ariaLabel: `Archive ${project.name}`,
      icon: <InboxOutlined />,
      onClick: confirmArchive,
    });
  }
  if (showUnarchive && onUnarchive) {
    destructiveItems.push({
      key: 'unarchive',
      label: 'Restore',
      ariaLabel: `Unarchive ${project.name}`,
      icon: <RollbackOutlined />,
      onClick: confirmUnarchive,
    });
  }
  if (showDelete && onDelete) {
    destructiveItems.push({
      key: 'delete',
      label: 'Delete project',
      ariaLabel: `Delete ${project.name}`,
      icon: <DeleteOutlined />,
      danger: true,
      onClick: confirmDelete,
    });
  }

  return (
    <RowOverflowMenu
      ariaLabel={`Actions for ${project.name}`}
      menuAriaLabel={`Actions menu ${project.name}`}
      items={items}
      destructiveItems={destructiveItems}
      busy={isThisBusy}
      disabled={disabled}
    />
  );
}
