import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from 'antd';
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
    Modal.confirm({
      title: 'Lưu trữ dự án này?',
      content: archiveConfirmDescription,
      okText: 'Lưu trữ',
      cancelText: 'Hủy',
      onOk: () => onArchive(project),
    });
  }, [archiveConfirmDescription, onArchive, project]);

  const confirmUnarchive = useCallback(() => {
    if (!onUnarchive) return;
    Modal.confirm({
      title: 'Khôi phục dự án này?',
      content: 'Dự án sẽ quay lại danh sách đang hoạt động.',
      okText: 'Khôi phục',
      cancelText: 'Hủy',
      onOk: () => onUnarchive(project),
    });
  }, [onUnarchive, project]);

  const confirmDelete = useCallback(() => {
    if (!onDelete) return;
    Modal.confirm({
      title: 'Xóa dự án này?',
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xóa',
      okButtonProps: { danger: true },
      cancelText: 'Hủy',
      onOk: () => onDelete(project),
    });
  }, [onDelete, project]);

  const items: RowOverflowMenuItem[] = [
    {
      key: 'view',
      label: 'Xem chi tiết',
      ariaLabel: `View details ${project.name}`,
      icon: <EyeOutlined />,
      onClick: () => navigate(`/projects/${project.id}`),
    },
  ];

  if (showEdit && onEdit) {
    items.push({
      key: 'edit',
      label: 'Chỉnh sửa',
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
      label: 'Đánh giá dự án',
      ariaLabel: `Evaluate ${project.name}`,
      icon: <StarOutlined />,
      onClick: () => onEvaluate(project),
    });
  }
  if (showUpdateStatus && onUpdateStatus) {
    items.push({
      key: 'status',
      label: 'Cập nhật trạng thái',
      ariaLabel: `Update status for ${project.name}`,
      icon: <SyncOutlined />,
      onClick: () => onUpdateStatus(project),
    });
  }

  const destructiveItems: RowOverflowMenuItem[] = [];
  if (showArchive && onArchive) {
    destructiveItems.push({
      key: 'archive',
      label: 'Lưu trữ',
      ariaLabel: `Archive ${project.name}`,
      icon: <InboxOutlined />,
      onClick: confirmArchive,
    });
  }
  if (showUnarchive && onUnarchive) {
    destructiveItems.push({
      key: 'unarchive',
      label: 'Khôi phục',
      ariaLabel: `Unarchive ${project.name}`,
      icon: <RollbackOutlined />,
      onClick: confirmUnarchive,
    });
  }
  if (showDelete && onDelete) {
    destructiveItems.push({
      key: 'delete',
      label: 'Xoá dự án',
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
