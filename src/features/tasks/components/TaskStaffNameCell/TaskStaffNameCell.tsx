import { Avatar, Tooltip } from 'antd';
import { Fragment } from 'react';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { UserNameLink } from '@/shared/ui/UserNameLink/UserNameLink';
import { UNASSIGNED_STAFF_LABEL } from '../../constants';
import type { TaskAssignee } from '../../schemas/task.schema';
import { dedupeTaskStaff, staffOptionKey } from '../../utils/staff';
import styles from './TaskStaffNameCell.module.scss';

interface TaskStaffNameCellProps {
  staff: TaskAssignee[];
  showAvatarForFirst?: boolean;
  /** When set, show plain text (no avatar / user links). */
  plainLabel?: string | null;
  /** Figma Task list: overlapping initials chips. */
  variant?: 'text' | 'avatars';
}

export function TaskStaffNameCell({
  staff,
  showAvatarForFirst = false,
  plainLabel,
  variant = 'text',
}: TaskStaffNameCellProps) {
  if (plainLabel) {
    return <span className={styles.plain}>{plainLabel}</span>;
  }

  const unique = dedupeTaskStaff(staff);
  if (!unique.length) {
    return <span className={styles.empty}>{UNASSIGNED_STAFF_LABEL}</span>;
  }

  if (variant === 'avatars') {
    return (
      <Avatar.Group className={styles.avatarGroup} size={32} max={{ count: 3 }}>
        {unique.map((member) => (
          <Tooltip key={staffOptionKey(member)} title={member.name}>
            {/* Span so Tooltip gets a real hover target inside Avatar.Group. */}
            <span className={styles.avatarHit}>
              <RoleInitialsAvatar name={member.name} role="member" size={32} />
            </span>
          </Tooltip>
        ))}
      </Avatar.Group>
    );
  }

  return (
    <span className={styles.root}>
      {unique.map((member, index) => (
        <Fragment key={staffOptionKey(member)}>
          {index > 0 ? <span className={styles.separator}>, </span> : null}
          <UserNameLink
            name={member.name}
            userId={member.userId}
            showAvatar={showAvatarForFirst && index === 0}
          />
        </Fragment>
      ))}
    </span>
  );
}
