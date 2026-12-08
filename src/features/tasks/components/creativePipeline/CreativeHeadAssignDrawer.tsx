import { Alert, Button, Drawer, Form, Input, Select } from 'antd';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import dayjs from 'dayjs';
import { useEffect, useMemo } from 'react';
import { DATETIME_SHORT_FORMAT } from '@/config/constants';
import type { ProjectUrgency } from '@/features/projects/schemas/project.schema';
import { ProjectUrgencyBadge } from '@/features/projects/components/ProjectUrgencyBadge/ProjectUrgencyBadge';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { useAssignCreativeHead } from '../../hooks/useAssignCreativeHead';
import { useAssignPickerCapacity } from '../../hooks/useAssignPickerCapacity';
import { useCreateTaskStaffOptions } from '../../hooks/useCreateTaskOptions';
import { useMyTaskList } from '../../hooks/useMyTaskList';
import { useUpdateMyTaskStatus } from '../../hooks/useUpdateMyTaskStatus';
import type { MyTask } from '../../schemas/task.schema';
import { computeTaskLevel } from '../../utils/taskLevel';
import {
  canChRefuseCreativeHandoff,
  canSelectAssignee,
  displayCapacityPercent,
  filterCreativeManagers,
  getAssigneeWorkload,
  isAwaitingCh,
  needsChBrief,
  resolveAssigneeAvailability,
} from '../../utils/creativePipeline';
import { openDeclineReasonModal } from '../../utils/declineReasonModal';
import { getTaskDeadline } from '../../utils/taskDetail';
import { normalizeTaskUrgencySetting, resolveTaskUrgencyDisplay } from '../../utils/taskUrgency';
import { ClassificationScale } from '../CreateTaskDrawer/ClassificationScale';
import { TaskUrgencySelect } from '../TaskUrgencySelect/TaskUrgencySelect';
import { AssigneeOptionLabel } from './AssigneeOptionLabel';
import styles from './creativePipeline.module.scss';

interface CreativeHeadAssignDrawerProps {
  open: boolean;
  task: MyTask | null;
  readOnly?: boolean;
  onClose: () => void;
}

type HeadFormValues = {
  description?: string;
  designThinking?: number;
  technical?: number;
  contentProcessing?: number;
  cmUserId?: string;
  cmNote?: string;
  urgency?: ProjectUrgency;
};

const CRITERION_LABELS = {
  designThinking: 'Design thinking',
  technical: 'Technical',
  contentProcessing: 'Content',
} as const;

const resolvePmDeadlineIso = (task: MyTask): string => getTaskDeadline(task);

const formatDeadlineShort = (iso: string): string => {
  const parsed = dayjs.utc(iso);
  return parsed.isValid() ? parsed.format(DATETIME_SHORT_FORMAT) : '—';
};

export function CreativeHeadAssignDrawer({
  open,
  task,
  readOnly = false,
  onClose,
}: CreativeHeadAssignDrawerProps) {
  const [form] = Form.useForm<HeadFormValues>();
  const currentUser = useAppSelector((state) => state.auth.user);
  const { mutate, isPending } = useAssignCreativeHead();
  const { mutate: updateStatus, isPending: isRefusing } = useUpdateMyTaskStatus();
  const { data: staffOptions = [] } = useCreateTaskStaffOptions(open);
  const { data: taskList } = useMyTaskList({ taskCategory: 'project' }, { enabled: open });
  const allTasks = useMemo(() => taskList?.items ?? [], [taskList?.items]);

  const {
    capacityByUserId,
    periodNote,
    isLoading: capacityLoading,
    isError: capacityError,
  } = useAssignPickerCapacity(task, open);

  const fillBrief = Boolean(task && needsChBrief(task));
  const lockedBrief = Boolean(task && !needsChBrief(task));
  const canSubmit = Boolean(task && !readOnly && isAwaitingCh(task));
  const canRefuse = Boolean(
    task && !readOnly && canChRefuseCreativeHandoff(task, currentUser?.role),
  );
  const busy = isPending || isRefusing;
  const canEditUrgency = fillBrief && canSubmit;

  const designThinking = Form.useWatch('designThinking', form);
  const technical = Form.useWatch('technical', form);
  const contentProcessing = Form.useWatch('contentProcessing', form);
  const computedLevel =
    designThinking != null && technical != null && contentProcessing != null
      ? computeTaskLevel(designThinking, technical, contentProcessing)
      : task?.level;

  const pmDeadlineLabel = task ? formatDeadlineShort(resolvePmDeadlineIso(task)) : '—';
  const urgencyDisplay = task ? resolveTaskUrgencyDisplay(task) : null;

  const cmOptions = useMemo(
    () =>
      filterCreativeManagers(staffOptions).map((staff) => {
        const workload = getAssigneeWorkload(allTasks, staff.userId ?? undefined);
        return {
          value: staff.userId ?? staff.code,
          label: staff.name,
          disabled: !canSelectAssignee(staff, allTasks, capacityByUserId),
          staff,
          activeCount: workload.activeCount,
          capacityPercent: displayCapacityPercent(staff, allTasks, capacityByUserId),
          availability: resolveAssigneeAvailability(staff, capacityByUserId),
        };
      }),
    [staffOptions, allTasks, capacityByUserId],
  );

  useEffect(() => {
    if (!open || !task) return;
    form.setFieldsValue({
      description: task.description,
      designThinking: fillBrief ? undefined : task.designThinking,
      technical: fillBrief ? undefined : task.technical,
      contentProcessing: fillBrief ? undefined : task.contentProcessing,
      cmUserId: task.creativeManager?.userId ?? task.staff[0]?.userId ?? undefined,
      cmNote: task.cmNote ?? '',
      urgency: normalizeTaskUrgencySetting(task.urgency),
    });
  }, [open, task, fillBrief, form]);

  const resetAndClose = () => {
    form.resetFields();
    onClose();
  };

  const handleCloseRequest = () => {
    if (busy) return;
    if (!readOnly && form.isFieldsTouched()) {
      openConfirmModal({
        title: 'Discard changes?',
        content: 'Entered details will not be saved.',
        okText: 'Discard',
        cancelText: 'Keep editing',
        tone: 'danger',
        onOk: resetAndClose,
      });
      return;
    }
    resetAndClose();
  };

  const handleRefuse = () => {
    if (!task) return;
    openDeclineReasonModal({
      title: 'Decline this task?',
      description: 'The task returns to PM as Declined and leaves the Creative Queue.',
      onConfirm: (reason) =>
        new Promise<void>((resolve, reject) => {
          updateStatus(
            {
              id: task.id,
              staffConfirmation: 'decline',
              staffNote: reason,
            },
            {
              onSuccess: () => {
                resetAndClose();
                resolve();
              },
              onError: (error) => reject(error),
            },
          );
        }),
    });
  };

  const handleSubmit = async () => {
    if (!task) return;
    const values = await form.validateFields();
    if (!values.cmUserId) return;
    // CH no longer sets Deadline Creative — BE keeps existing or falls back to PM deadline.
    mutate(
      {
        id: task.id,
        payload: {
          cmUserId: values.cmUserId,
          description: values.description,
          designThinking: values.designThinking,
          technical: values.technical,
          contentProcessing: values.contentProcessing,
          cmNote: values.cmNote,
          ...(fillBrief && values.urgency ? { urgency: values.urgency } : {}),
        },
      },
      { onSuccess: resetAndClose },
    );
  };

  return (
    <Drawer
      className={styles.assignDrawer}
      title={fillBrief ? 'Add brief & assign CM' : 'Assign to CM'}
      open={open}
      onClose={handleCloseRequest}
      width={480}
      destroyOnHidden
      maskClosable={!busy}
      footer={
        <div className={styles.footer}>
          <Button onClick={handleCloseRequest} disabled={busy}>
            {canSubmit || canRefuse ? 'Cancel' : 'Close'}
          </Button>
          {canRefuse ? (
            <Button danger loading={isRefusing} disabled={busy} onClick={handleRefuse}>
              Decline
            </Button>
          ) : null}
          {canSubmit ? (
            <Button
              type="primary"
              loading={isPending}
              disabled={busy}
              onClick={() => void handleSubmit()}
            >
              {fillBrief ? 'Save & assign CM' : 'Assign CM'}
            </Button>
          ) : null}
        </div>
      }
    >
      {task ? (
        <div className={styles.root}>
          <div className={styles.contextCard}>
            <p className={styles.contextTitle}>
              {task.taskCode} — {task.taskName}
            </p>
            <p className={`${styles.contextMeta} ${styles.metaInline}`}>
              <span>
                {task.projectName}
                {task.projectManager.name ? ` · ${task.projectManager.name}` : ''}
              </span>
              {!canEditUrgency && urgencyDisplay ? (
                <ProjectUrgencyBadge urgency={urgencyDisplay} />
              ) : null}
            </p>
          </div>

          <Form
            form={form}
            layout="vertical"
            size="small"
            requiredMark={fillBrief}
            className={styles.compactForm}
          >
            <Form.Item label="PM deadline" className={styles.deadlineField}>
              <div className={styles.deadlineValue}>{pmDeadlineLabel}</div>
            </Form.Item>

            {canEditUrgency ? (
              <Form.Item
                name="urgency"
                label="Urgency"
                className={styles.urgencyField}
                rules={[{ required: true, message: 'Select a level' }]}
              >
                <TaskUrgencySelect disabled={readOnly} />
              </Form.Item>
            ) : null}

            {lockedBrief ? (
              <div className={styles.briefCard}>
                <div className={styles.briefBlock}>{task.description || '—'}</div>
                <div className={styles.briefMetrics}>
                  <span className={styles.metricChip}>Level {task.level}</span>
                  <span className={styles.metricChip}>DT {task.designThinking}</span>
                  <span className={styles.metricChip}>Tech {task.technical}</span>
                  <span className={styles.metricChip}>Content {task.contentProcessing}</span>
                </div>
              </div>
            ) : (
              <>
                <Form.Item
                  name="description"
                  label="Brief"
                  rules={[{ required: true, message: 'Please enter a brief' }]}
                >
                  <Input.TextArea
                    rows={2}
                    disabled={readOnly}
                    placeholder="Describe the work, technical requirements..."
                  />
                </Form.Item>
                <div className={styles.classificationHeader}>
                  <span>Difficulty classification</span>
                  {computedLevel != null ? (
                    <span className={styles.levelBadge}>Level {computedLevel}</span>
                  ) : null}
                </div>
                <div className={styles.criteriaGrid}>
                  <Form.Item
                    name="designThinking"
                    label={CRITERION_LABELS.designThinking}
                    rules={[{ required: true, message: 'Select a level' }]}
                    className={styles.criterionColumn}
                  >
                    <ClassificationScale disabled={readOnly} />
                  </Form.Item>
                  <Form.Item
                    name="technical"
                    label={CRITERION_LABELS.technical}
                    rules={[{ required: true, message: 'Select a level' }]}
                    className={styles.criterionColumn}
                  >
                    <ClassificationScale disabled={readOnly} />
                  </Form.Item>
                  <Form.Item
                    name="contentProcessing"
                    label={CRITERION_LABELS.contentProcessing}
                    rules={[{ required: true, message: 'Select a level' }]}
                    className={styles.criterionColumn}
                  >
                    <ClassificationScale disabled={readOnly} />
                  </Form.Item>
                </div>
              </>
            )}

            <Form.Item
              name="cmUserId"
              label="Creative Manager"
              rules={[{ required: canSubmit, message: 'Select a Creative Manager' }]}
              className={styles.cmField}
              extra={
                <span className={styles.capacityHint}>
                  {periodNote}
                  <span className={styles.capacityHintSep}>·</span>
                  Overloaded assignees remain selectable; capacity can exceed 100%.
                  {capacityLoading ? ' Loading…' : null}
                  {capacityError ? ' Using estimated figures.' : null}
                </span>
              }
            >
              <Select
                showSearch
                optionFilterProp="label"
                disabled={readOnly}
                placeholder="Select CM by workload"
                options={cmOptions}
                popupMatchSelectWidth={false}
                classNames={{ popup: { root: styles.staffSelectPopup } }}
                styles={{ popup: { root: { minWidth: 400 } } }}
                optionRender={(option) => {
                  const data = option.data as {
                    staff: (typeof cmOptions)[number]['staff'];
                    activeCount: number;
                    capacityPercent: number;
                    availability: (typeof cmOptions)[number]['availability'];
                  };
                  return (
                    <AssigneeOptionLabel
                      staff={data.staff}
                      activeCount={data.activeCount}
                      capacityPercent={data.capacityPercent}
                      availability={data.availability}
                    />
                  );
                }}
              />
            </Form.Item>
            {cmOptions.length === 0 ? (
              <Alert type="warning" showIcon message="No Creative Manager available." />
            ) : null}

            <Form.Item name="cmNote" label="CM note" className={styles.noteField}>
              <Input disabled={readOnly} placeholder="Optional" />
            </Form.Item>
          </Form>
        </div>
      ) : null}
    </Drawer>
  );
}
