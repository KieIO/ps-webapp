import { useMemo } from 'react';
import { Avatar } from 'antd';
import { DEPARTMENT_LABELS, type UserDepartment } from '@/features/users/constants';
import { useUserList } from '@/features/users/hooks/useUserList';
import { UserNameLink } from '@/shared/ui/UserNameLink/UserNameLink';
import { getAvatarTone } from '@/shared/utils/avatarTone';
import { getInitials } from '@/shared/utils/person';
import type { PersonWithCode } from '../../schemas/project.schema';
import styles from './ProjectMembersPanel.module.scss';

/** Figma member avatars — solid fills with white initials. */
const MEMBER_AVATAR_SOLIDS = [
  '#0f73ff',
  '#02b19c',
  '#e854b2',
  '#e37a02',
  '#7c5cff',
  '#0ea5e9',
] as const;

/** Compact dept label for Figma-style "Designer · Creative" lines. */
const MEMBER_DEPT_SHORT: Partial<Record<UserDepartment, string>> = {
  creative_hcm: 'Creative',
  creative_ag: 'Creative',
  project: 'Project',
};

function memberAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return MEMBER_AVATAR_SOLIDS[hash % MEMBER_AVATAR_SOLIDS.length] ?? getAvatarTone(seed);
}

function departmentSubtitle(code: string | null | undefined): string {
  if (!code) return '';
  if (code in MEMBER_DEPT_SHORT) return MEMBER_DEPT_SHORT[code as UserDepartment] ?? '';
  if (code in DEPARTMENT_LABELS) return DEPARTMENT_LABELS[code as UserDepartment];
  return code;
}

interface ProjectMembersPanelProps {
  members: PersonWithCode[];
  pm?: PersonWithCode | null;
}

type MemberRow = PersonWithCode & { subtitle: string };

export function ProjectMembersPanel({ members, pm }: ProjectMembersPanelProps) {
  const { data: usersData } = useUserList({}, { enabled: members.length > 0 || Boolean(pm?.code) });
  const usersById = useMemo(() => {
    const map = new Map<string, { jobTitleName?: string | null; department?: string | null }>();
    for (const user of usersData?.items ?? []) {
      if (user.id) map.set(user.id, user);
    }
    return map;
  }, [usersData?.items]);

  const rows = useMemo((): MemberRow[] => {
    const resolveSubtitle = (person: PersonWithCode, isPm: boolean): string => {
      if (isPm) return 'PM · Phụ trách dự án';
      const user = person.userId ? usersById.get(person.userId) : undefined;
      const title = user?.jobTitleName?.trim();
      const dept = departmentSubtitle(user?.department);
      if (title && dept) return `${title} · ${dept}`;
      if (title) return title;
      return 'Thành viên dự án';
    };

    const ordered: MemberRow[] = [];
    const seen = new Set<string>();

    if (pm?.code || pm?.name) {
      const key = pm.code || pm.userId || pm.name;
      ordered.push({ ...pm, subtitle: resolveSubtitle(pm, true) });
      seen.add(key);
    }

    for (const member of members) {
      const key = member.code || member.userId || member.name;
      if (seen.has(key)) continue;
      if (pm?.code && member.code === pm.code) continue;
      if (pm?.userId && member.userId && member.userId === pm.userId) continue;
      ordered.push({ ...member, subtitle: resolveSubtitle(member, false) });
      seen.add(key);
    }

    return ordered;
  }, [members, pm, usersById]);

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Thành viên</h3>
        <span className={styles.count}>{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className={styles.empty}>Chưa có thành viên.</p>
      ) : (
        <ul className={styles.list}>
          {rows.map((member) => {
            const seed = member.name || member.code;
            return (
              <li key={`${member.code}-${member.userId ?? member.name}`} className={styles.item}>
                <Avatar
                  size={32}
                  className={styles.avatar}
                  style={{ backgroundColor: memberAvatarColor(seed) }}
                  aria-label={member.name}
                >
                  {getInitials(member.name)}
                </Avatar>
                <div className={styles.info}>
                  <p className={styles.name}>
                    <UserNameLink name={member.name} userId={member.userId} />
                  </p>
                  <p className={styles.role}>{member.subtitle}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
