import { Empty, Tag } from 'antd';
import { useMemo } from 'react';
import dayjs from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import { formatMilestoneQuantity } from '@/features/tracker/utils/milestoneMarkers';
import type { ProjectMilestone } from '../../schemas/milestone.schema';
import styles from './ProjectMilestonesSection.module.scss';

interface ProjectMilestonesSectionProps {
  milestones?: ProjectMilestone[] | null;
}

export function ProjectMilestonesSection({ milestones }: ProjectMilestonesSectionProps) {
  const rows = useMemo(() => {
    const list = milestones ?? [];
    return [...list].sort(
      (a, b) => dayjs(a.deadlineDate).valueOf() - dayjs(b.deadlineDate).valueOf(),
    );
  }, [milestones]);

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Milestones</h3>
        {rows.length > 0 ? <span className={styles.count}>{rows.length}</span> : null}
      </div>

      {rows.length === 0 ? (
        <Empty
          description="No milestones for this project yet"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <ul className={styles.list}>
          {rows.map((milestone) => {
            const volume = formatMilestoneQuantity(milestone);
            const note = milestone.note?.trim() ?? '';
            const dateLabel = dayjs(milestone.deadlineDate).isValid()
              ? dayjs(milestone.deadlineDate).format(DATE_FORMAT)
              : milestone.deadlineDate;

            return (
              <li key={milestone.id} className={styles.item}>
                <div className={styles.itemMain}>
                  <strong className={styles.name}>{milestone.name}</strong>
                  <span className={styles.meta}>
                    {dateLabel}
                    {volume ? ` · ${volume}` : ''}
                    {milestone.outsideTimeline ? ' · Outside timeline' : ''}
                  </span>
                  {note ? <span className={styles.note}>{note}</span> : null}
                </div>
                <Tag className={milestone.completed ? styles.tagDone : styles.tagOpen}>
                  {milestone.completed ? 'Done' : 'Open'}
                </Tag>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
