import { Alert, Button, Empty } from 'antd';
import { useState } from 'react';
import dayjs from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import { usePermission } from '@/shared/hooks/usePermission';
import { CreateOvertimeModal } from '../CreateOvertimeModal/CreateOvertimeModal';
import { OvertimeDetailDrawer } from '../OvertimeDetailDrawer/OvertimeDetailDrawer';
import { OvertimeStatusBadge } from '../OvertimeStatusBadge/OvertimeStatusBadge';
import { useOvertimeList } from '../../hooks/useOvertime';
import styles from './ProjectOvertimeSection.module.scss';

interface ProjectOvertimeSectionProps {
  projectId: string;
}

export function ProjectOvertimeSection({ projectId }: ProjectOvertimeSectionProps) {
  const { can } = usePermission();
  const canRequest = can('REQUEST_OT');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data = [], isLoading, isError, refetch } = useOvertimeList({ projectId }, canRequest);

  if (!canRequest) {
    return null;
  }

  return (
    <>
      <aside className={styles.panel}>
        <div className={styles.header}>
          <h3 className={styles.title}>Overtime</h3>
          {canRequest ? (
            <Button className={styles.createBtn} onClick={() => setCreateOpen(true)}>
              Request OT
            </Button>
          ) : null}
        </div>

        {isError ? (
          <Alert
            type="error"
            showIcon
            message="Could not load overtime"
            action={
              <Button size="small" onClick={() => void refetch()}>
                Retry
              </Button>
            }
          />
        ) : isLoading ? (
          <p className={styles.muted}>Loading…</p>
        ) : data.length === 0 ? (
          <Empty
            description="No overtime for this project yet"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          <ul className={styles.list}>
            {data.slice(0, 8).map((row) => (
              <li key={row.id}>
                <button type="button" className={styles.item} onClick={() => setDetailId(row.id)}>
                  <div className={styles.itemMain}>
                    <strong>
                      {dayjs(row.otDate).format(DATE_FORMAT)} ·{' '}
                      {row.assignee.name || row.assignee.code} · {row.estimatedHours}h
                    </strong>
                    <span className={styles.meta}>
                      {row.startTime}–{row.endTime}
                    </span>
                  </div>
                  <OvertimeStatusBadge status={row.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <CreateOvertimeModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultProjectId={projectId}
      />

      <OvertimeDetailDrawer
        open={Boolean(detailId)}
        overtimeId={detailId}
        onClose={() => setDetailId(null)}
      />
    </>
  );
}
