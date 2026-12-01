import { Button, Empty, Input, Modal, Spin } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import {
  useApproveOvertime,
  usePendingOvertime,
  useRejectOvertime,
} from '@/features/overtime/hooks/useOvertime';
import styles from './OtRequestsSection.module.scss';

export function OtRequestsSection() {
  const { data = [], isLoading, isError, refetch } = usePendingOvertime(true);
  const approveMutation = useApproveOvertime();
  const rejectMutation = useRejectOvertime();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleReject = () => {
    if (!rejectId || !rejectReason.trim()) return;
    rejectMutation.mutate(
      { id: rejectId, payload: { reason: rejectReason.trim() } },
      {
        onSuccess: () => {
          setRejectId(null);
          setRejectReason('');
        },
      },
    );
  };

  const preview = data.slice(0, 4);

  return (
    <>
      <CardWrapper
        title={
          <span className={styles.titleWithBadge}>
            Awaiting your approval
            {data.length > 0 ? <span className={styles.countBadge}>{data.length}</span> : null}
          </span>
        }
        className={styles.card}
      >
        {isLoading ? (
          <div className={styles.loading}>
            <Spin size="small" />
          </div>
        ) : isError ? (
          <div className={styles.error}>
            <span>Could not load pending OT requests.</span>
            <Button size="small" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : preview.length === 0 ? (
          <Empty
            description="No OT requests awaiting approval"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          <div className={styles.list}>
            {preview.map((item) => {
              const name = item.assignee.name || item.requestedBy.name || '—';
              return (
                <article key={item.id} className={styles.item}>
                  <RoleInitialsAvatar name={name === '—' ? '?' : name} role="member" size={40} />
                  <div className={styles.itemBody}>
                    <div className={styles.itemTitle}>
                      <strong>{name}</strong>
                      <span className={styles.hours}>+{item.estimatedHours}h</span>
                    </div>
                    <p className={styles.project}>
                      {item.project.name || 'Non-project'} · {dayjs(item.otDate).format('DD/MM')} ·{' '}
                      {item.startTime}–{item.endTime}
                    </p>
                  </div>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      aria-label="Approve OT"
                      disabled={approveMutation.isPending}
                      onClick={() => approveMutation.mutate(item.id)}
                    >
                      <CheckOutlined />
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      aria-label="Decline OT"
                      onClick={() => {
                        setRejectId(item.id);
                        setRejectReason('');
                      }}
                    >
                      <CloseOutlined />
                    </button>
                  </div>
                </article>
              );
            })}
            <Link to={ROUTES.OVERTIME} className={styles.footerLink}>
              View all OT requests
            </Link>
          </div>
        )}
      </CardWrapper>

      <Modal
        title="Decline OT"
        open={Boolean(rejectId)}
        onCancel={() => setRejectId(null)}
        onOk={handleReject}
        okText="Decline"
        okButtonProps={{ danger: true, disabled: !rejectReason.trim() }}
        confirmLoading={rejectMutation.isPending}
        destroyOnHidden
      >
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          placeholder="Enter decline reason..."
        />
      </Modal>
    </>
  );
}
