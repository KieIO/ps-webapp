import { ArrowRightOutlined } from '@ant-design/icons';
import { Button, Form, Input, InputNumber, Modal, Segmented, Select } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildMyTaskDetailPath } from '@/config/constants';
import { ROLES } from '@/config/permissions';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import {
  EVALUATE_TASK_ASSIGNED_QUANTITY_LABEL,
  EVALUATE_TASK_COMPLETED_QUANTITY_LABEL,
  EVALUATE_TASK_NOTE_LABEL,
  EVALUATE_TASK_NOTE_PLACEHOLDER,
  EVALUATE_TASK_REMAINDER_BUTTON,
  EVALUATE_TASK_REMAINDER_HINT,
  MY_TASK_COLUMN_HEADERS,
  PROJECT_EVALUATION_SCORE_OPTIONS,
} from '../../constants';
import { useSpawnEvaluationRemainder } from '../../hooks/useSpawnEvaluationRemainder';
import { useUpdateMyTaskPmEvaluation } from '../../hooks/useUpdateMyTaskPmEvaluation';
import type { MyTask, UpdateMyTaskPmEvaluationRequest } from '../../schemas/task.schema';
import {
  computeCompletionPercentFromQuantity,
  deriveCompletedQuantityFromPercent,
} from '../../utils/evaluationCompletion';
import {
  buildEvaluationRemainderAutoNote,
  canSpawnEvaluationRemainder,
  computeAcceptedRemainderQuantity,
} from '../../utils/evaluationRemainder';
import { formatTaskStaffNames } from '../../utils/staff';
import { isSplitParentTask } from '../../utils/creativePipeline';
import {
  EVALUATION_LAYER_TITLES,
  canEvaluateCmHandoffPackage,
  isCreativePastChToCmHandoff,
  type EvaluationWriteLayer,
} from '../../utils/taskEvaluation';
import editStyles from '../EditTaskModal/EditTaskModal.module.scss';
import styles from './EvaluateTaskModal.module.scss';

interface EvaluateTaskModalProps {
  open: boolean;
  task: MyTask | null;
  onClose: () => void;
  onSuccess?: () => void;
}

type EvaluateTaskFormValues = UpdateMyTaskPmEvaluationRequest & {
  /** UI-only — drives %; not persisted separately. */
  completedQuantity: number;
  /** Required when spawning an evaluation remainder sibling. */
  changeReason?: string;
};

type RemainderLink = {
  id: string;
  taskName: string;
  taskCode: string;
  quantity: number;
};

const resolveLockedLayer = (
  role: string | undefined,
  handoffPackage: boolean,
  pastChToCm: boolean,
): EvaluationWriteLayer | null => {
  if (role === ROLES.ADMIN) {
    if (handoffPackage) return null;
    if (pastChToCm) return 'ch';
    return 'staff';
  }
  if (role === ROLES.PM) {
    if (pastChToCm) return 'ch';
    return 'staff';
  }
  if (role === ROLES.CREATIVE_MANAGER) return 'staff';
  if (role === ROLES.CREATIVE_HEAD || role === ROLES.HEAD) {
    return handoffPackage ? 'handoff' : 'staff';
  }
  return 'staff';
};

export function EvaluateTaskModal({ open, task, onClose, onSuccess }: EvaluateTaskModalProps) {
  const [form] = Form.useForm<EvaluateTaskFormValues>();
  const role = useAppSelector((state) => state.auth.user?.role);
  const { mutate, isPending } = useUpdateMyTaskPmEvaluation();
  const { mutate: spawnRemainder, isPending: isSpawning } = useSpawnEvaluationRemainder();
  const [workingTask, setWorkingTask] = useState<MyTask | null>(task);
  const [remainderLink, setRemainderLink] = useState<RemainderLink | null>(null);
  /** SL giao lúc mở modal — giữ sau spawn để UI không nhảy theo quantity đã thu nhỏ. */
  const [originalAssignedQuantity, setOriginalAssignedQuantity] = useState(0);
  const [acceptedAtSpawn, setAcceptedAtSpawn] = useState<number | null>(null);
  const [adminLayer, setAdminLayer] = useState<EvaluationWriteLayer>('ch');
  const handoffPackage = Boolean(task && canEvaluateCmHandoffPackage(task));
  const splitParent = Boolean(task && isSplitParentTask(task));
  const pastChToCm = Boolean(task && isCreativePastChToCmHandoff(task));
  const lockedLayer = resolveLockedLayer(role, handoffPackage, pastChToCm);
  const layer = lockedLayer ?? adminLayer;
  const adminLayerOptions = useMemo(
    () =>
      [
        { label: 'Creative Head', value: 'ch' as const },
        { label: 'CM package', value: 'handoff' as const },
        // Staff scores live on children for split parents — Admin must open the child.
        ...(splitParent ? [] : [{ label: 'Staff result', value: 'staff' as const }]),
      ] as { label: string; value: EvaluationWriteLayer }[],
    [splitParent],
  );

  useEffect(() => {
    if (!open) {
      setRemainderLink(null);
      setWorkingTask(null);
      setOriginalAssignedQuantity(0);
      setAcceptedAtSpawn(null);
      return;
    }
    // After spawn in this session, ignore prop refreshes that would wipe accepted qty.
    if (task && !remainderLink) {
      if (isSplitParentTask(task)) {
        setAdminLayer((prev) => (prev === 'staff' ? 'handoff' : prev));
      }
      setWorkingTask(task);
      const originalAssigned =
        task.originalAssignedQuantity != null
          ? Math.round(task.originalAssignedQuantity)
          : Math.round(task.quantity ?? 0);
      setOriginalAssignedQuantity(originalAssigned);

      if (layer === 'handoff') {
        const percent = task.handoffCompletionPercent ?? 0;
        form.setFieldsValue({
          completedQuantity: deriveCompletedQuantityFromPercent(percent, originalAssigned),
          completionPercent: percent,
          pmEvaluation: task.handoffEvaluation ?? '',
          pmNote: task.handoffNote ?? '',
        });
        return;
      }

      if (layer === 'ch') {
        const percent = task.chCompletionPercent ?? 0;
        form.setFieldsValue({
          completedQuantity: deriveCompletedQuantityFromPercent(percent, originalAssigned),
          completionPercent: percent,
          pmEvaluation: task.chEvaluation ?? '',
          pmNote: task.chNote ?? '',
        });
        return;
      }

      if (task.evaluationRemainderTaskId && task.evaluationRemainderTaskCode) {
        const accepted = Math.round(task.quantity ?? 0);
        setAcceptedAtSpawn(accepted);
        setRemainderLink({
          id: task.evaluationRemainderTaskId,
          taskName: task.taskName,
          taskCode: task.evaluationRemainderTaskCode,
          quantity: Math.round(task.evaluationRemainderQuantity ?? 0),
        });
        form.setFieldsValue({
          completedQuantity: accepted,
          completionPercent: computeCompletionPercentFromQuantity(accepted, originalAssigned),
          pmEvaluation: task.pmEvaluation,
          pmNote: task.pmNote,
        });
        return;
      }

      form.setFieldsValue({
        completedQuantity: deriveCompletedQuantityFromPercent(
          task.completionPercent,
          originalAssigned,
        ),
        completionPercent: task.completionPercent ?? 0,
        pmEvaluation: task.pmEvaluation,
        pmNote: task.pmNote,
      });
    }
  }, [open, task, form, remainderLink, layer]);

  const watchedCompleted = Form.useWatch('completedQuantity', form);
  const assignedQuantity = originalAssignedQuantity;
  const completedQuantity = Math.round(
    acceptedAtSpawn != null ? acceptedAtSpawn : (watchedCompleted ?? 0),
  );
  const remainderQuantity = computeAcceptedRemainderQuantity(assignedQuantity, completedQuantity);
  const showRemainderAction = Boolean(
    layer === 'staff' &&
      workingTask &&
      canSpawnEvaluationRemainder(
        { ...workingTask, quantity: assignedQuantity },
        completedQuantity,
      ) &&
      !remainderLink,
  );

  const remainderSummary = useMemo(() => {
    if (assignedQuantity <= 0) return null;
    const achieved = Math.min(Math.max(0, completedQuantity), assignedQuantity);
    if (remainderLink) {
      return `Accepted ${achieved} / ${assignedQuantity} · split ${remainderLink.quantity}`;
    }
    return `Accepted ${achieved} / ${assignedQuantity}${
      remainderQuantity > 0 ? ` · Remaining ${remainderQuantity}` : ''
    }`;
  }, [assignedQuantity, completedQuantity, remainderLink, remainderQuantity]);

  const handleClose = () => {
    form.resetFields();
    setRemainderLink(null);
    setWorkingTask(null);
    setOriginalAssignedQuantity(0);
    setAcceptedAtSpawn(null);
    onClose();
  };

  const handleValuesChange = (changed: Partial<EvaluateTaskFormValues>) => {
    if (!('completedQuantity' in changed) || remainderLink) return;
    if (assignedQuantity <= 0) return;
    const nextCompleted = Math.min(
      Math.max(0, Math.round(changed.completedQuantity ?? 0)),
      assignedQuantity,
    );
    if (nextCompleted !== changed.completedQuantity) {
      form.setFieldValue('completedQuantity', nextCompleted);
    }
    form.setFieldValue(
      'completionPercent',
      computeCompletionPercentFromQuantity(nextCompleted, assignedQuantity),
    );
  };

  const handleSpawnRemainder = () => {
    if (!workingTask || assignedQuantity <= 0) return;
    const accepted = Math.round(form.getFieldValue('completedQuantity') ?? 0);
    if (!canSpawnEvaluationRemainder({ ...workingTask, quantity: assignedQuantity }, accepted)) {
      return;
    }

    const changeReason = String(form.getFieldValue('changeReason') ?? '').trim();
    if (!changeReason) {
      form.setFields([{ name: 'changeReason', errors: ['Enter a change reason'] }]);
      return;
    }

    spawnRemainder(
      { id: workingTask.id, payload: { acceptedQuantity: accepted, changeReason } },
      {
        onSuccess: (result) => {
          const remainderQty = Math.round(result.remainderTask.quantity ?? 0);
          setWorkingTask(result.sourceTask);
          setAcceptedAtSpawn(accepted);
          setRemainderLink({
            id: result.remainderTask.id,
            taskName: result.remainderTask.taskName,
            taskCode: result.remainderTask.taskCode,
            quantity: remainderQty,
          });
          // Header giữ SL giao gốc; % trên form = phần đã chấp nhận / SL gốc (vd 3/15 → 20%).
          form.setFieldsValue({
            completedQuantity: accepted,
            completionPercent: computeCompletionPercentFromQuantity(accepted, assignedQuantity),
          });
        },
      },
    );
  };

  const handleFinish = (values: EvaluateTaskFormValues) => {
    if (!workingTask) return;

    // Always derive % from SL đạt when quantity is the source of truth. Integer % alone
    // cannot distinguish nearby quantities (17/117 and 18/117 both round to 15%).
    // Staff / handoff (CH) / ch (PM) all use the same SL → % rule when SL giao > 0.
    const assignedForPercent =
      originalAssignedQuantity > 0 ? originalAssignedQuantity : assignedQuantity;
    let completionPercent = values.completionPercent ?? 0;
    if (assignedForPercent > 0) {
      const accepted =
        layer === 'staff' && remainderLink && acceptedAtSpawn != null
          ? acceptedAtSpawn
          : Math.round(values.completedQuantity ?? 0);
      completionPercent = computeCompletionPercentFromQuantity(accepted, assignedForPercent);
    }
    const typedNote = (values.pmNote ?? '').trim();
    let pmNote = values.pmNote ?? '';
    if (!typedNote && remainderLink && acceptedAtSpawn != null && originalAssignedQuantity > 0) {
      pmNote = buildEvaluationRemainderAutoNote({
        acceptedQuantity: acceptedAtSpawn,
        originalAssignedQuantity,
        remainderTaskCode: remainderLink.taskCode,
        remainderQuantity: remainderLink.quantity,
      });
    }

    mutate(
      {
        id: workingTask.id,
        payload: {
          completionPercent,
          pmEvaluation: values.pmEvaluation ?? '',
          pmNote,
          ...(handoffPackage || layer === 'ch' || layer === 'handoff' ? { layer } : {}),
        },
      },
      {
        onSuccess: () => {
          form.resetFields();
          setRemainderLink(null);
          setWorkingTask(null);
          setOriginalAssignedQuantity(0);
          setAcceptedAtSpawn(null);
          onSuccess?.();
          onClose();
        },
      },
    );
  };

  const modalTitle =
    layer === 'ch' || layer === 'handoff'
      ? EVALUATION_LAYER_TITLES[layer]
      : handoffPackage
        ? EVALUATION_LAYER_TITLES.staff
        : 'Evaluate task';

  return (
    <Modal
      title={modalTitle}
      open={open}
      onCancel={handleClose}
      onOk={() => form.submit()}
      okText="Save"
      confirmLoading={isPending}
      destroyOnHidden
      width={480}
      okButtonProps={{ disabled: isSpawning }}
    >
      {workingTask ? (
        <div className={editStyles.contextCard}>
          <div className={editStyles.contextItem}>
            <span className={editStyles.readOnlyLabel}>{MY_TASK_COLUMN_HEADERS.projectName}</span>
            <span className={editStyles.contextValue}>{workingTask.projectName}</span>
          </div>
          <div className={editStyles.contextItem}>
            <span className={editStyles.readOnlyLabel}>{MY_TASK_COLUMN_HEADERS.taskName}</span>
            <span className={editStyles.contextValue}>{workingTask.taskName}</span>
          </div>
          <div className={editStyles.contextItem}>
            <span className={editStyles.readOnlyLabel}>{MY_TASK_COLUMN_HEADERS.staffName}</span>
            <span className={editStyles.contextValue}>
              {formatTaskStaffNames(workingTask.staff, '—')}
            </span>
          </div>
          {assignedQuantity > 0 ? (
            <div className={editStyles.contextItem}>
              <span className={editStyles.readOnlyLabel}>
                {EVALUATE_TASK_ASSIGNED_QUANTITY_LABEL}
              </span>
              <span className={editStyles.contextValue}>{assignedQuantity}</span>
            </div>
          ) : null}
          {remainderSummary ? (
            <div className={editStyles.contextItem}>
              <span className={editStyles.readOnlyLabel}>Summary</span>
              <span className={editStyles.contextValue}>{remainderSummary}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        onValuesChange={handleValuesChange}
        requiredMark={false}
        disabled={isPending || isSpawning}
      >
        {lockedLayer == null ? (
          <Form.Item label="Evaluation layer">
            <Segmented
              block
              value={layer}
              onChange={(value) => setAdminLayer(value as EvaluationWriteLayer)}
              options={adminLayerOptions}
            />
          </Form.Item>
        ) : null}
        {assignedQuantity > 0 ? (
          <div className={editStyles.row}>
            <Form.Item
              name="completedQuantity"
              label={EVALUATE_TASK_COMPLETED_QUANTITY_LABEL}
              rules={[
                { required: true, message: 'Enter accepted quantity' },
                {
                  type: 'integer',
                  message: 'Quantity must be a whole number',
                },
              ]}
              extra={
                remainderLink
                  ? `Remainder split · keep ${completedQuantity} / ${assignedQuantity}`
                  : `Max ${assignedQuantity}`
              }
            >
              <InputNumber
                min={0}
                max={assignedQuantity}
                precision={0}
                step={1}
                disabled={Boolean(remainderLink) || isPending || isSpawning}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item
              name="completionPercent"
              label={MY_TASK_COLUMN_HEADERS.completion}
              rules={[{ required: true, message: 'Enter completion %' }]}
              extra={
                remainderLink
                  ? 'Based on original assigned qty (accepted / assigned) — remainder split to a new task.'
                  : 'Auto-calculated from accepted / assigned quantity'
              }
            >
              <InputNumber
                min={0}
                max={100}
                precision={0}
                addonAfter="%"
                disabled
                style={{ width: '100%' }}
              />
            </Form.Item>
          </div>
        ) : (
          <Form.Item
            name="completionPercent"
            label={MY_TASK_COLUMN_HEADERS.completion}
            rules={[{ required: true, message: 'Enter completion %' }]}
          >
            <InputNumber min={0} max={100} precision={0} addonAfter="%" style={{ width: '100%' }} />
          </Form.Item>
        )}
        <Form.Item name="pmEvaluation" label={MY_TASK_COLUMN_HEADERS.evaluation}>
          <Select allowClear placeholder="—" options={[...PROJECT_EVALUATION_SCORE_OPTIONS]} />
        </Form.Item>
        <Form.Item name="pmNote" label={EVALUATE_TASK_NOTE_LABEL}>
          <Input.TextArea rows={3} placeholder={EVALUATE_TASK_NOTE_PLACEHOLDER} />
        </Form.Item>
        {showRemainderAction ? (
          <Form.Item
            name="changeReason"
            label="Change reason"
            extra="Required when splitting the remainder."
          >
            <Input.TextArea
              rows={2}
              placeholder="e.g. A completed 3; remainder will be assigned later"
            />
          </Form.Item>
        ) : null}
      </Form>

      {showRemainderAction ? (
        <div className={styles.remainderPanel}>
          <p className={styles.remainderHint}>{EVALUATE_TASK_REMAINDER_HINT}</p>
          <Button
            type="default"
            block
            loading={isSpawning}
            disabled={isPending}
            onClick={handleSpawnRemainder}
          >
            {EVALUATE_TASK_REMAINDER_BUTTON} ({remainderQuantity})
          </Button>
        </div>
      ) : null}

      {remainderLink ? (
        <div className={styles.remainderPanel}>
          <div className={styles.remainderCard}>
            <div className={styles.remainderCardHeader}>
              <span className={styles.remainderChip}>Remainder task created</span>
              <span className={styles.remainderQty}>SL {remainderLink.quantity}</span>
            </div>
            <div className={styles.remainderBody}>
              <p className={styles.remainderCode}>{remainderLink.taskCode}</p>
              <p className={styles.remainderName}>{remainderLink.taskName}</p>
              <p className={styles.remainderMeta}>Same parent · Staff unassigned</p>
            </div>
            <Link className={styles.remainderLink} to={buildMyTaskDetailPath(remainderLink.id)}>
              Open details
              <ArrowRightOutlined className={styles.remainderLinkIcon} />
            </Link>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
