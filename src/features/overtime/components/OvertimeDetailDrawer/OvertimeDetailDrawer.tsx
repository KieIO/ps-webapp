import {
  Alert,
  Button,
  Descriptions,
  Drawer,
  Form,
  Input,
  Modal,
  Space,
  Spin,
  Tooltip,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DATE_FORMAT, DATETIME_SHORT_FORMAT, buildMyTaskDetailPath } from '@/config/constants';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { AssignOtTaskModal } from '../AssignOtTaskModal/AssignOtTaskModal';
import { EditOvertimeModal } from '../EditOvertimeModal/EditOvertimeModal';
import { OvertimeStatusBadge } from '../OvertimeStatusBadge/OvertimeStatusBadge';
import {
  canEditOvertimeRequest,
  formatOtReasonCategories,
  overtimeEditDisabledReason,
} from '../../constants';
import {
  useApproveOvertime,
  useOvertimeDetail,
  useRejectOvertime,
  useReviewOtResult,
} from '../../hooks/useOvertime';
import styles from './OvertimeDetailDrawer.module.scss';

interface OvertimeDetailDrawerProps {
  overtimeId: string | null;
  open: boolean;
  onClose: () => void;
}

export function OvertimeDetailDrawer({ overtimeId, open, onClose }: OvertimeDetailDrawerProps) {
  const { can } = usePermission();
  const canRequest = can('REQUEST_OT');
  const canApprove = can('APPROVE_OT');
  // Final OT result confirmation is Head/Admin only.
  const canReviewResult = canApprove;

  const { data: record, isLoading, isError, refetch } = useOvertimeDetail(overtimeId, open);
  const approveMutation = useApproveOvertime();
  const rejectMutation = useRejectOvertime();
  const reviewMutation = useReviewOtResult();

  const [rejectOpen, setRejectOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [rejectForm] = Form.useForm<{ reason: string }>();
  const [reviewForm] = Form.useForm<{ note: string }>();

  const handleClose = () => {
    setRejectOpen(false);
    setAssignOpen(false);
    setReviewOpen(false);
    setEditOpen(false);
    onClose();
  };

  const status = record?.status;
  const reasonCategoriesLabel = formatOtReasonCategories(record?.reasonCategories);
  const actorUserId = useAppSelector((state) => state.auth.user?.id);
  const editAccess =
    status && record
      ? {
          status,
          requestedByUserId: record.requestedBy.userId,
          actorUserId,
        }
      : null;
  const canEdit = Boolean(editAccess && canEditOvertimeRequest(editAccess));
  const editDisabledReason = editAccess ? overtimeEditDisabledReason(editAccess) : null;

  const editButton = canRequest ? (
    <Tooltip title={editDisabledReason ?? undefined}>
      <span className={styles.editTrigger}>
        <Button disabled={!canEdit} onClick={() => setEditOpen(true)}>
          Edit
        </Button>
      </span>
    </Tooltip>
  ) : null;

  return (
    <>
      <Drawer
        title="OT request details"
        open={open}
        onClose={handleClose}
        width={520}
        destroyOnHidden
      >
        {isLoading ? (
          <div className={styles.loading}>
            <Spin />
          </div>
        ) : isError || !record ? (
          <Alert
            type="error"
            showIcon
            message="Could not load OT details"
            action={
              <Button size="small" onClick={() => void refetch()}>
                Retry
              </Button>
            }
          />
        ) : (
          <div className={styles.body}>
            <div className={styles.statusRow}>
              <OvertimeStatusBadge status={record.status} />
            </div>

            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Project">
                {record.project.name || record.project.code}
              </Descriptions.Item>
              <Descriptions.Item label="OT staff">
                {record.assignee.name || record.assignee.code}
              </Descriptions.Item>
              <Descriptions.Item label="Requester">
                {record.requestedBy.name || record.requestedBy.code}
              </Descriptions.Item>
              <Descriptions.Item label="OT date">
                {dayjs(record.otDate).format(DATE_FORMAT)}
              </Descriptions.Item>
              <Descriptions.Item label="Time window">
                {record.startTime} – {record.endTime}
              </Descriptions.Item>
              <Descriptions.Item label="Estimated">{record.estimatedHours}h</Descriptions.Item>
              <Descriptions.Item label="Actual">
                {record.actualHours != null ? `${record.actualHours}h` : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="OT reason">
                {reasonCategoriesLabel || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Description">{record.reason || '—'}</Descriptions.Item>
              {record.task?.id || record.taskName ? (
                <Descriptions.Item label="OT task">
                  {record.task?.id ? (
                    <Link to={buildMyTaskDetailPath(record.task.id)}>
                      {record.task.name || record.taskName || 'View task'}
                    </Link>
                  ) : (
                    record.taskName
                  )}
                </Descriptions.Item>
              ) : null}
              {record.staffNote ? (
                <Descriptions.Item label="Staff note">{record.staffNote}</Descriptions.Item>
              ) : null}
              {record.rejectReason ? (
                <Descriptions.Item label="Rejection reason">
                  {record.rejectReason}
                </Descriptions.Item>
              ) : null}
              {record.approvedBy ? (
                <Descriptions.Item label="Approver">
                  {record.approvedBy.name}
                  {record.approvedAt
                    ? ` · ${dayjs(record.approvedAt).format(DATETIME_SHORT_FORMAT)}`
                    : ''}
                </Descriptions.Item>
              ) : null}
              {record.resultReviewNote ? (
                <Descriptions.Item label="Review note">{record.resultReviewNote}</Descriptions.Item>
              ) : null}
            </Descriptions>

            <Space className={styles.actions} wrap>
              {editButton}

              {canApprove && status === 'pending' ? (
                <>
                  <Button
                    type="primary"
                    className={styles.approve}
                    loading={approveMutation.isPending}
                    onClick={() => approveMutation.mutate(record.id)}
                  >
                    Approve
                  </Button>
                  <Button danger onClick={() => setRejectOpen(true)}>
                    Reject
                  </Button>
                </>
              ) : null}

              {canRequest && status === 'approved' ? (
                <Button type="primary" onClick={() => setAssignOpen(true)}>
                  Assign OT task
                </Button>
              ) : null}

              {canReviewResult && status === 'awaiting_review' ? (
                <Button type="primary" onClick={() => setReviewOpen(true)}>
                  Review result
                </Button>
              ) : null}
            </Space>
          </div>
        )}
      </Drawer>

      <Modal
        title="Reject OT"
        open={rejectOpen}
        onCancel={() => setRejectOpen(false)}
        onOk={() => rejectForm.submit()}
        okText="Reject"
        okButtonProps={{ danger: true }}
        confirmLoading={rejectMutation.isPending}
        destroyOnHidden
      >
        <Form
          form={rejectForm}
          layout="vertical"
          onFinish={(values) => {
            if (!record) return;
            rejectMutation.mutate(
              { id: record.id, payload: { reason: values.reason.trim() } },
              { onSuccess: () => setRejectOpen(false) },
            );
          }}
        >
          <Form.Item
            name="reason"
            label="Rejection reason"
            rules={[{ required: true, message: 'Enter a rejection reason' }]}
          >
            <Input.TextArea rows={3} placeholder="Reason…" />
          </Form.Item>
        </Form>
      </Modal>

      {record ? (
        <AssignOtTaskModal
          open={assignOpen}
          overtime={record}
          onClose={() => setAssignOpen(false)}
          onAssigned={() => void refetch()}
        />
      ) : null}

      <EditOvertimeModal
        open={editOpen}
        record={record ?? null}
        onClose={() => setEditOpen(false)}
      />

      <Modal
        title="Review OT result"
        open={reviewOpen}
        onCancel={() => setReviewOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form form={reviewForm} layout="vertical">
          <Form.Item name="note" label="Notes">
            <Input.TextArea rows={3} placeholder="Review notes (optional)" />
          </Form.Item>
          <Space>
            <Button
              type="primary"
              loading={reviewMutation.isPending}
              onClick={() => {
                if (!record) return;
                const note = (reviewForm.getFieldValue('note') as string | undefined)?.trim() ?? '';
                reviewMutation.mutate(
                  { id: record.id, payload: { approve: true, note } },
                  { onSuccess: () => setReviewOpen(false) },
                );
              }}
            >
              Approve result
            </Button>
            <Button
              danger
              loading={reviewMutation.isPending}
              onClick={() => {
                if (!record) return;
                const note = (reviewForm.getFieldValue('note') as string | undefined)?.trim() ?? '';
                if (!note) {
                  reviewForm.setFields([
                    { name: 'note', errors: ['Enter a reason to reject the result'] },
                  ]);
                  return;
                }
                reviewMutation.mutate(
                  { id: record.id, payload: { approve: false, note } },
                  { onSuccess: () => setReviewOpen(false) },
                );
              }}
            >
              Reject result
            </Button>
          </Space>
        </Form>
      </Modal>
    </>
  );
}
