import { Avatar } from 'antd';
import classNames from 'classnames';
import { getAvatarRoleStyle, type AvatarRoleTone } from '@/shared/utils/avatarTone';
import { getInitials } from '@/shared/utils/person';
import styles from './RoleInitialsAvatar.module.scss';

interface RoleInitialsAvatarProps {
  name: string;
  role: AvatarRoleTone;
  size?: number;
  className?: string;
  /** Accessible name override (defaults to `name`). */
  ariaLabel?: string;
}

/** Shared initials chip for Tracker PM/CM and Projects PM / members. */
export function RoleInitialsAvatar({
  name,
  role,
  size = 26,
  className,
  ariaLabel,
}: RoleInitialsAvatarProps) {
  return (
    <Avatar
      size={size}
      className={classNames(styles.avatar, className)}
      style={getAvatarRoleStyle(role)}
      aria-label={ariaLabel ?? name}
    >
      {getInitials(name)}
    </Avatar>
  );
}
