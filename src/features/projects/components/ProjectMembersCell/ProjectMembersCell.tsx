import { Avatar, Tooltip } from 'antd';
import type { PersonWithCode } from '@/features/projects/schemas/project.schema';
import { getAvatarTone } from '@/shared/utils/avatarTone';
import { getInitials } from '@/shared/utils/person';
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
          <Avatar
            size={28}
            className={styles.avatar}
            style={{ backgroundColor: getAvatarTone(member.name || member.code) }}
          >
            {getInitials(member.name)}
          </Avatar>
        </Tooltip>
      ))}
    </Avatar.Group>
  );
}
