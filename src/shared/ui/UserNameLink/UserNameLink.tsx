import { Avatar, Button } from 'antd';
import classNames from 'classnames';
import { useNavigate } from 'react-router-dom';
import { buildUserDetailPath } from '@/config/constants';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { getAvatarTone, type AvatarRoleTone } from '@/shared/utils/avatarTone';
import { getInitials } from '@/shared/utils/person';
import styles from './UserNameLink.module.scss';

interface UserNameLinkProps {
  name: string;
  userId?: string | null;
  showAvatar?: boolean;
  /** Shared Tracker/Projects palette. Omit to keep hash tone elsewhere. */
  avatarRole?: AvatarRoleTone;
}

export function UserNameLink({ name, userId, showAvatar = false, avatarRole }: UserNameLinkProps) {
  const navigate = useNavigate();

  const content = showAvatar ? (
    <span className={styles.withAvatar}>
      {avatarRole ? (
        <RoleInitialsAvatar name={name} role={avatarRole} size={28} className={styles.avatar} />
      ) : (
        <Avatar
          size={28}
          className={styles.avatar}
          style={{ backgroundColor: getAvatarTone(name) }}
        >
          {getInitials(name)}
        </Avatar>
      )}
      <span className={styles.name}>{name}</span>
    </span>
  ) : (
    <span className={styles.name}>{name}</span>
  );

  if (!userId) {
    return content;
  }

  return (
    <Button
      type="link"
      className={classNames(styles.link, showAvatar && styles.linkWithAvatar)}
      onClick={() => navigate(buildUserDetailPath(userId))}
    >
      {content}
    </Button>
  );
}
