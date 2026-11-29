import { useCallback, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Dropdown, Modal, Spin } from 'antd';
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
import type { Project } from '../../schemas/project.schema';
import styles from './ProjectRowActions.module.scss';

/** Horizontal ⋯ — round dots, Figma weight (Ant EllipsisOutlined reads too thin). */
function EllipsisIcon() {
  return (
    <svg
      className={styles.triggerIcon}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden
      focusable="false"
    >
      <circle cx="3" cy="8" r="1.5" fill="currentColor" />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
      <circle cx="13" cy="8" r="1.5" fill="currentColor" />
    </svg>
  );
}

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

type MenuAction = {
  key: string;
  label: string;
  ariaLabel: string;
  icon: ReactNode;
  danger?: boolean;
  onClick: () => void;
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
  const [open, setOpen] = useState(false);
  const isBusy = busyProjectId != null;
  const isThisBusy = busyProjectId === project.id;
  const disabled = isBusy && !isThisBusy;

  const closeThen = useCallback((fn: () => void) => {
    setOpen(false);
    // Defer so the overlay unmounts before modal/navigation steals focus.
    window.setTimeout(fn, 0);
  }, []);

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

  const primary: MenuAction[] = [
    {
      key: 'view',
      label: 'Xem chi tiết',
      ariaLabel: `View details ${project.name}`,
      icon: <EyeOutlined />,
      onClick: () => closeThen(() => navigate(`/projects/${project.id}`)),
    },
  ];

  if (showEdit && onEdit) {
    primary.push({
      key: 'edit',
      label: 'Chỉnh sửa',
      ariaLabel: `Edit ${project.name}`,
      icon: <EditOutlined />,
      onClick: () => closeThen(() => onEdit(project)),
    });
  }
  if (showAssign && onAssign) {
    primary.push({
      key: 'assign',
      label: 'Giao task',
      ariaLabel: `Assign staff for ${project.name}`,
      icon: <UserAddOutlined />,
      onClick: () => closeThen(() => onAssign(project)),
    });
  }
  if (showEvaluate && onEvaluate) {
    primary.push({
      key: 'evaluate',
      label: 'Đánh giá dự án',
      ariaLabel: `Evaluate ${project.name}`,
      icon: <StarOutlined />,
      onClick: () => closeThen(() => onEvaluate(project)),
    });
  }
  if (showUpdateStatus && onUpdateStatus) {
    primary.push({
      key: 'status',
      label: 'Cập nhật trạng thái',
      ariaLabel: `Update status for ${project.name}`,
      icon: <SyncOutlined />,
      onClick: () => closeThen(() => onUpdateStatus(project)),
    });
  }

  const destructive: MenuAction[] = [];
  if (showArchive && onArchive) {
    destructive.push({
      key: 'archive',
      label: 'Lưu trữ',
      ariaLabel: `Archive ${project.name}`,
      icon: <InboxOutlined />,
      onClick: () => closeThen(confirmArchive),
    });
  }
  if (showUnarchive && onUnarchive) {
    destructive.push({
      key: 'unarchive',
      label: 'Khôi phục',
      ariaLabel: `Unarchive ${project.name}`,
      icon: <RollbackOutlined />,
      onClick: () => closeThen(confirmUnarchive),
    });
  }
  if (showDelete && onDelete) {
    destructive.push({
      key: 'delete',
      label: 'Xoá dự án',
      ariaLabel: `Delete ${project.name}`,
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => closeThen(confirmDelete),
    });
  }

  const renderItem = (action: MenuAction) => (
    <button
      key={action.key}
      type="button"
      className={`${styles.item}${action.danger ? ` ${styles.itemDanger}` : ''}`}
      aria-label={action.ariaLabel}
      disabled={isThisBusy}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        action.onClick();
      }}
    >
      <span className={styles.itemIcon} aria-hidden>
        {action.icon}
      </span>
      <span className={styles.itemLabel}>{action.label}</span>
    </button>
  );

  return (
    <Dropdown
      trigger={['hover', 'click']}
      open={open}
      onOpenChange={(next) => {
        if (disabled) return;
        setOpen(next);
      }}
      mouseEnterDelay={0}
      mouseLeaveDelay={0.12}
      placement="bottomRight"
      transitionName=""
      destroyOnHidden
      rootClassName={styles.dropdownRoot}
      popupRender={() => (
        <div
          className={styles.menu}
          role="menu"
          aria-label={`Actions menu ${project.name}`}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          {isThisBusy ? (
            <div className={styles.busy}>
              <Spin size="small" />
            </div>
          ) : (
            <>
              {primary.map(renderItem)}
              {destructive.length > 0 ? <div className={styles.divider} role="separator" /> : null}
              {destructive.map(renderItem)}
            </>
          )}
        </div>
      )}
    >
      <Button
        type="text"
        size="small"
        className={styles.trigger}
        aria-label={`Actions for ${project.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        icon={isThisBusy ? <Spin size="small" /> : <EllipsisIcon />}
        onClick={(e) => e.stopPropagation()}
      />
    </Dropdown>
  );
}
