import { Avatar, Tooltip } from 'antd';
import type { PersonWithCode } from '@/features/projects/schemas/project.schema';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import styles from './ProjectMembersCell.module.scss';

interface ProjectMembersCellProps {
  members: PersonWithCode[];
  emptyClassName?: string;
}

export function ProjectMembersCell({ members, emptyClassName }: ProjectMembersCellProps) {
  if (!members.length) {
    return emptyClassName ? <span className={emptyClassName}>—</span> : null;
  }

  return (
    <Avatar.Group
      className={styles.group}
      max={{ count: 3, style: { backgroundColor: '#E5E7EB', color: '#374151', fontSize: 11 } }}
      size={28}
    >
      {members.map((member) => (
        <Tooltip key={member.userId ?? member.code} title={member.name}>
          {/* Span so Tooltip gets a real hover target inside Avatar.Group. */}
          <span className={styles.avatarHit}>
            <RoleInitialsAvatar name={member.name || member.code} role="member" size={28} />
          </span>
        </Tooltip>
      ))}
    </Avatar.Group>
  );
}
