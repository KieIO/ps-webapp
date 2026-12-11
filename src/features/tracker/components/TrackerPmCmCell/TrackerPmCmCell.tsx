import { Avatar, Tooltip } from 'antd';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import styles from './TrackerPmCmCell.module.scss';

interface TrackerPmCmCellProps {
  pm: string;
  cm?: string[] | null;
}

/** Tracker PM/CM: overlapping role chips (shared palette with Projects). */
export function TrackerPmCmCell({ pm, cm }: TrackerPmCmCellProps) {
  const people: Array<{ key: string; name: string; role: 'pm' | 'cm' }> = [];
  const pmName = pm.trim();
  if (pmName) {
    people.push({ key: `pm-${pmName}`, name: pmName, role: 'pm' });
  }
  for (const name of cm ?? []) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    if (pmName && trimmed.toLowerCase() === pmName.toLowerCase()) continue;
    people.push({ key: `cm-${trimmed}`, name: trimmed, role: 'cm' });
  }

  if (people.length === 0) {
    return <span className={styles.empty}>—</span>;
  }

  return (
    <Avatar.Group className={styles.group} size={26} aria-label="PM/CM">
      {people.map((person) => (
        <Tooltip key={person.key} title={`${person.role === 'pm' ? 'PM' : 'CM'}: ${person.name}`}>
          {/* Span so Tooltip gets a real hover target inside Avatar.Group. */}
          <span className={styles.avatarHit}>
            <RoleInitialsAvatar
              name={person.name}
              role={person.role}
              size={26}
              ariaLabel={`${person.role === 'pm' ? 'PM' : 'CM'} ${person.name}`}
            />
          </span>
        </Tooltip>
      ))}
    </Avatar.Group>
  );
}
