import {
  Alert,
  Button,
  Checkbox,
  Collapse,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Select,
  message,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildMyTaskDetailPath, DATETIME_SHORT_FORMAT } from '@/config/constants';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import { ROLES } from '@/config/permissions';
import type {
  ProjectUrgency,
  ProjectUrgencyColor,
} from '@/features/projects/schemas/project.schema';
import { useTaskScoreList } from '@/features/task-scores/hooks/useTaskScoreList';
import { resolveTaskType } from '@/features/task-scores/utils/resolveTaskType';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { MY_TASK_COLUMN_HEADERS } from '../../constants';
import { useAssignPickerCapacity } from '../../hooks/useAssignPickerCapacity';
import { useCreateTaskStaffOptions } from '../../hooks/useCreateTaskOptions';
import { useCreativeSplitChildren } from '../../hooks/useCreativeSplitChildren';
import { useMyTaskList } from '../../hooks/useMyTaskList';
import { useUpdateCreativePipeline } from '../../hooks/useUpdateCreativePipeline';
import type { MyTask } from '../../schemas/task.schema';
import {
  formatTaskDateTimeCompact,
  fromTaskDeadline,
  isCreativeDeadlineAfterPmDeadline,
  toTaskDeadline,
} from '../../utils/taskDates';
import { computeTaskLevel } from '../../utils/taskLevel';
import { wholeTaskQuantityRule, nonNegativeWholeQuantityRule } from '../../utils/taskQuantity';
import { defaultSplitChildName, parseTaskScoreName } from '../../utils/taskScoreName';
import {
  canChangeCreativeLevelRole,
  canEditCreativePipelineTask,
  canEditSplitParentTotal,
  canReassignCreativeManager,
  canReassignCreativeStaff,
  canSelectAssignee,
  displayCapacityPercent,
  filterAssignableExecutorsForDepartmentPool,
  filterCreativeManagers,
  getAssigneeWorkload,
  isCreativeLevelLockedByStaffConfirm,
  inferParentTaskCodeFromSplit,
  isQaSplitChildTask,
  isSplitChildQuantityLocked,
  isSplitChildTask,
  isSplitParentTask,
  pickPrimaryEditableSplitChild,
  SPLIT_CHILD_BADGE_LABEL,
  SPLIT_PARENT_BADGE_LABEL,
  resolveAssigneeAvailability,
  resolveEffectivePipelineStage,
  resolveWholeAssignStaff,
  sumSplitChildrenQuantity,
} from '../../utils/creativePipeline';
import {
  canEditCreativeDeadline,
  canEditCreativeScheduleMeta,
  CREATIVE_DEADLINE_META_EDIT_HINT,
} from '../../utils/creativeVisibility';
import { resolveEditAssignDepartmentPool } from '../../utils/staffAvailability';
import { getTaskDeadline } from '../../utils/taskDetail';
import {
  isTaskMetaEditLockedByStatus,
  TASK_META_EDIT_STATUS_LOCKED_MESSAGE,
} from '../../utils/taskStatusLock';
import { normalizeTaskUrgencySetting, resolveTaskUrgencyDisplay } from '../../utils/taskUrgency';
import { ClassificationScale } from '../CreateTaskDrawer/ClassificationScale';
import { TaskConfirmationBadge } from '../TaskConfirmationBadge/TaskConfirmationBadge';
import { TaskUrgencySelect } from '../TaskUrgencySelect/TaskUrgencySelect';
import {
  CreativeDeadlineFieldExtra,
  CreativeDeadlineFieldLabel,
} from '../CreativeDeadlineFieldLabel/CreativeDeadlineFieldLabel';
import { AssigneeOptionLabel } from './AssigneeOptionLabel';
import { CreativeAssignModeSection } from './CreativeAssignModeSection';
import pipelineStyles from './creativePipeline.module.scss';
import styles from './CreativeEditDrawer.module.scss';

/** Stable empty list — `data = []` in destructuring allocates a new array every render. */
const EMPTY_SPLIT_FAMILY: MyTask[] = [];

/** Wide enough for avatar + name + capacity meta (Assign column is often ~half drawer). */
const STAFF_SELECT_POPUP_PROPS = {
  popupMatchSelectWidth: false as const,
  classNames: { popup: { root: pipelineStyles.staffSelectPopup } },
  styles: { popup: { root: { minWidth: 400 } } },
};

/** Short urgency labels for Figma summary pills (matches Task board compact). */
const SUMMARY_URGENCY_LABELS: Record<ProjectUrgencyColor, string> = {
  red: 'High',
  orange: 'Med',
  yellow: 'Feedback',
  cyan: 'Brief',
  purple: 'Freelancer',
  green: 'Low',
  gray: 'Closed',
};

const URGENCY_TAG_CLASS: Record<ProjectUrgencyColor, string> = {
  red: styles.urgencyRed,
  orange: styles.urgencyOrange,
  yellow: styles.urgencyYellow,
  cyan: styles.urgencyCyan,
  purple: styles.urgencyPurple,
  green: styles.urgencyGreen,
  gray: styles.urgencyGray,
};

interface CreativeEditDrawerProps {
  open: boolean;
  task: MyTask | null;
  onClose: () => void;
}

type EditFormValues = {
  description?: string;
  additionalFactors?: string;
  quantity?: number;
  childQuantities?: Record<string, number>;
  /** Per existing child — shown only while that child's SL differs from saved. */
  childChangeReasons?: Record<string, string | undefined>;
  deadline?: dayjs.Dayjs | null;
  creativeDeadline?: dayjs.Dayjs | null;
  urgency?: ProjectUrgency;
  designThinking?: number;
  technical?: number;
  contentProcessing?: number;
  staffUserId?: string;
  cmUserId?: string;
  staffNote?: string;
  changeReason?: string;
  newChildren?: {
    name?: string;
    description?: string;
    quantity?: number;
    staffUserId?: string;
    creativeDeadline?: dayjs.Dayjs | null;
    asQa?: boolean;
    qaLevel?: number;
  }[];
};

/** Stable fingerprint for unsaved-change checks (avoids false positives from isFieldsTouched). */
const snapshotEditFormValues = (values: EditFormValues): string => {
  const childQuantities = values.childQuantities ?? {};
  const sortedChildEntries = Object.keys(childQuantities)
    .sort()
    .map((id) => [id, Number(childQuantities[id])]);
  const newChildren = (values.newChildren ?? []).map((row) => ({
    name: row.name ?? '',
    description: row.description ?? '',
    quantity: row.quantity ?? null,
    staffUserId: row.staffUserId ?? '',
    creativeDeadline: row.creativeDeadline?.isValid?.() ? row.creativeDeadline.toISOString() : null,
    asQa: Boolean(row.asQa),
    qaLevel: row.qaLevel ?? null,
  }));

  const childChangeReasons = values.childChangeReasons ?? {};
  const sortedChildReasons = Object.keys(childChangeReasons)
    .sort()
    .map((id) => [id, (childChangeReasons[id] ?? '').trim()]);

  return JSON.stringify({
    description: values.description ?? '',
    additionalFactors: values.additionalFactors ?? '',
    quantity: values.quantity ?? null,
    childQuantities: sortedChildEntries,
    childChangeReasons: sortedChildReasons,
    deadline: values.deadline?.isValid?.() ? values.deadline.toISOString() : null,
    creativeDeadline: values.creativeDeadline?.isValid?.()
      ? values.creativeDeadline.toISOString()
      : null,
    urgency: values.urgency ?? null,
    designThinking: values.designThinking ?? null,
    technical: values.technical ?? null,
    contentProcessing: values.contentProcessing ?? null,
    staffUserId: values.staffUserId ?? '',
    cmUserId: values.cmUserId ?? '',
    staffNote: values.staffNote ?? '',
    changeReason: values.changeReason ?? '',
    newChildren,
  });
};

export function CreativeEditDrawer({ open, task, onClose }: CreativeEditDrawerProps) {
  const [form] = Form.useForm<EditFormValues>();
  const baselineSnapshotRef = useRef<string | null>(null);
  /** Child SL edited by user — not auto-filled when parent SL tổng changes. */
  const [manualChildQtyIds, setManualChildQtyIds] = useState<Set<string>>(() => new Set());
  const role = useAppSelector((state) => state.auth.user?.role);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const { mutate, isPending } = useUpdateCreativePipeline();
  const { data: staffOptions = [] } = useCreateTaskStaffOptions(open);
  const { data: taskScoreList } = useTaskScoreList({ search: 'QA' }, { enabled: open });
  const { data: taskList } = useMyTaskList({ taskCategory: 'project' }, { enabled: open });
  const allTasks = useMemo(() => taskList?.items ?? [], [taskList?.items]);
  const stagePreview = task ? resolveEffectivePipelineStage(task) : undefined;
  const needsSplitFamily = Boolean(
    open &&
      task &&
      (stagePreview === 'split' ||
        (task.parentTaskId && (task.taskKind === 'split' || !task.taskKind))),
  );
  const {
    data: splitFamilyData,
    isLoading: splitFamilyLoading,
    isError: splitFamilyError,
  } = useCreativeSplitChildren(task?.id, { enabled: needsSplitFamily });
  const splitFamily = splitFamilyData ?? EMPTY_SPLIT_FAMILY;
  const watchedCreativeDeadline = Form.useWatch('creativeDeadline', form);
  const watchedPmDeadline = Form.useWatch('deadline', form);
  const watchedNewChildren = Form.useWatch('newChildren', form);
  const capacityDeadlineOverride = useMemo(
    () => (watchedCreativeDeadline?.isValid() ? toTaskDeadline(watchedCreativeDeadline) : null),
    [watchedCreativeDeadline],
  );
  const {
    capacityByUserId,
    periodNote,
    isLoading: capacityLoading,
  } = useAssignPickerCapacity(task, open, capacityDeadlineOverride);

  const canEdit = Boolean(task && canEditCreativePipelineTask(task, role, userId));
  const statusLocked = Boolean(
    task && isTaskMetaEditLockedByStatus(task.staffConfirmation) && role !== ROLES.ADMIN,
  );
  const readOnlyMessage =
    statusLocked && task
      ? TASK_META_EDIT_STATUS_LOCKED_MESSAGE(task.staffConfirmation)
      : 'You can only view this task.';
  const isCreator = Boolean(userId && task?.createdById && userId === task.createdById);
  const canEditSchedule =
    canEdit && (canEditCreativeScheduleMeta(role) || isCreator || role === ROLES.HEAD);
  const canEditLevel = Boolean(
    task &&
      (canChangeCreativeLevelRole(role) || isCreator) &&
      !isCreativeLevelLockedByStaffConfirm(task),
  );
  const levelLocked = Boolean(task && isCreativeLevelLockedByStaffConfirm(task));
  const canReassign = Boolean(task && canReassignCreativeStaff(task, role) && canEdit);
  const canReassignCm = Boolean(task && canReassignCreativeManager(task, role) && canEdit);
  const stage = task ? resolveEffectivePipelineStage(task) : undefined;
  const splitParent = Boolean(task && isSplitParentTask(task));
  const splitChild = Boolean(task && isSplitChildTask(task));
  // Match BE: Admin/PM/Head/creator anytime; CM only on assigned_staff / split child.
  const canEditCreativeDl =
    canEdit &&
    (canEditCreativeDeadline(role) || isCreator || role === ROLES.HEAD) &&
    (canEditCreativeScheduleMeta(role) ||
      isCreator ||
      role === ROLES.HEAD ||
      stage === 'assigned_staff' ||
      splitChild);
  const lockedParentTotal = useMemo(() => {
    if (splitParent && task) return task.quantity;
    if (splitChild && task?.parentTaskId) {
      return (
        allTasks.find((entry) => entry.id === task.parentTaskId)?.quantity ??
        // Parent may be absent from oversight lists — fall back to family sum + this child's known total via API parent qty when available.
        undefined
      );
    }
    return undefined;
  }, [allTasks, splitChild, splitParent, task]);
  const quantityRequired =
    !splitParent && !splitChild && (stage === 'assigned_staff' || stage === 'split');
  const canEditSplitTotal = Boolean(canEdit && canEditSplitParentTotal(role, userId, task));
  /** Awaiting CH/CM: only Admin / creator (or PM when creator missing) may change SL tổng. */
  const canEditAwaitingParentQuantity = Boolean(
    canEdit && (role === ROLES.ADMIN || isCreator || (role === ROLES.PM && !task?.createdById)),
  );
  const quantityLockedOnAwaiting =
    (stage === 'awaiting_cm' || stage === 'awaiting_ch') && !canEditAwaitingParentQuantity;
  // Add siblings only from the parent drawer — child edit stays focused on this part.
  const canAddSplitChild = Boolean(
    canEdit && (role === ROLES.ADMIN || role === ROLES.CREATIVE_MANAGER) && splitParent,
  );
  /** Existing child SL shares write gate with the drawer (Employee never reaches canEdit). */
  const canEditChildQty = canEdit;
  const urgencyDisplay = task ? resolveTaskUrgencyDisplay(task) : null;
  const pmDeadlineIso = task ? getTaskDeadline(task) : null;
  const pmDeadlineLimit = watchedPmDeadline?.isValid()
    ? watchedPmDeadline
    : pmDeadlineIso
      ? fromTaskDeadline(pmDeadlineIso)
      : null;
  const creativeAfterPm = isCreativeDeadlineAfterPmDeadline(
    watchedCreativeDeadline,
    pmDeadlineLimit,
  );
  const pmDeadlineLabel = pmDeadlineIso ? formatTaskDateTimeCompact(pmDeadlineIso) : '—';
  const creativeDeadlineLabel = task?.creativeDeadline
    ? formatTaskDateTimeCompact(task.creativeDeadline)
    : '—';
  const quantityFamily = useMemo(() => {
    if (!splitParent && !splitChild) return EMPTY_SPLIT_FAMILY;
    return [...splitFamily].sort((a, b) => a.taskCode.localeCompare(b.taskCode));
  }, [splitChild, splitFamily, splitParent]);
  const effectiveParentTotal = useMemo(() => {
    if (lockedParentTotal != null) return lockedParentTotal;
    if (quantityFamily.length > 0) return sumSplitChildrenQuantity(quantityFamily);
    return undefined;
  }, [lockedParentTotal, quantityFamily]);
  const headerQuantity =
    effectiveParentTotal != null
      ? effectiveParentTotal
      : task && task.quantity > 0
        ? task.quantity
        : null;
  const watchedChildQuantities = Form.useWatch('childQuantities', form);
  const watchedParentQuantity = Form.useWatch('quantity', form);
  const dirtyExistingChildIds = useMemo(() => {
    const ids = new Set<string>();
    for (const child of quantityFamily) {
      if (isSplitChildQuantityLocked(child)) continue;
      const fromForm = watchedChildQuantities?.[child.id];
      if (fromForm == null || !Number.isFinite(Number(fromForm))) continue;
      if (Math.abs(Number(fromForm) - child.quantity) > 1e-6) ids.add(child.id);
    }
    return ids;
  }, [quantityFamily, watchedChildQuantities]);
  const qaLevelOptions = useMemo(() => {
    const scores = taskScoreList?.items ?? [];
    const levels = new Map<number, string>();
    for (const score of scores) {
      const type = resolveTaskType(score.taskType, score.name).trim().toLowerCase();
      if (type !== 'qa') continue;
      const { level } = parseTaskScoreName(score.name);
      if (level == null || level < 1 || level > 5) continue;
      levels.set(level, `QA ${level}`);
    }
    return [...levels.entries()]
      .sort(([a], [b]) => a - b)
      .map(([value, label]) => ({ value, label }));
  }, [taskScoreList?.items]);
  const existingAllocatedFromForm = useMemo(() => {
    if (quantityFamily.length === 0) return 0;
    return quantityFamily.reduce((sum, child) => {
      if (isQaSplitChildTask(child)) return sum;
      const fromForm = watchedChildQuantities?.[child.id];
      const qty = fromForm != null ? Number(fromForm) : child.quantity;
      return sum + (Number.isFinite(qty) ? qty : 0);
    }, 0);
  }, [quantityFamily, watchedChildQuantities]);
  const newChildrenAllocated = useMemo(
    () =>
      (watchedNewChildren ?? []).reduce((sum, row) => {
        if (row?.asQa) return sum;
        const qty = Number(row?.quantity);
        return sum + (Number.isFinite(qty) && qty > 0 ? qty : 0);
      }, 0),
    [watchedNewChildren],
  );
  const allocatedFromForm = existingAllocatedFromForm + newChildrenAllocated;
  const parentTotalFromForm =
    watchedParentQuantity != null && Number.isFinite(Number(watchedParentQuantity))
      ? Number(watchedParentQuantity)
      : (effectiveParentTotal ?? allocatedFromForm);
  const allocationWithinParent =
    quantityFamily.length === 0 || allocatedFromForm <= parentTotalFromForm;
  const designThinking = Form.useWatch('designThinking', form);
  const technical = Form.useWatch('technical', form);
  const contentProcessing = Form.useWatch('contentProcessing', form);
  // Prefer form watches, else task criteria — never fall back to stale task.level alone
  // (header vs expanded box would disagree before Form.useWatch hydrates).
  const computedLevel = useMemo(() => {
    const design = designThinking ?? task?.designThinking;
    const tech = technical ?? task?.technical;
    const content = contentProcessing ?? task?.contentProcessing;
    if (design != null && tech != null && content != null) {
      return computeTaskLevel(design, tech, content);
    }
    return task?.level;
  }, [
    designThinking,
    technical,
    contentProcessing,
    task?.designThinking,
    task?.technical,
    task?.contentProcessing,
    task?.level,
  ]);

  const staffSelectOptions = useMemo(() => {
    const pool = resolveEditAssignDepartmentPool(task, staffOptions) ?? 'creative';
    const base = filterAssignableExecutorsForDepartmentPool(staffOptions, pool, role, userId);
    const currentStaff = task
      ? (resolveWholeAssignStaff(task)[0] ?? task.staff[0] ?? undefined)
      : undefined;
    const withCurrent =
      currentStaff?.userId && !base.some((entry) => entry.userId === currentStaff.userId)
        ? [currentStaff, ...base]
        : base;

    return withCurrent.map((staff) => {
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
    });
  }, [staffOptions, allTasks, capacityByUserId, role, userId, task]);

  const cmSelectOptions = useMemo(() => {
    const base = filterCreativeManagers(staffOptions);
    const currentCm = task?.creativeManager;
    const withCurrent =
      currentCm?.userId && !base.some((entry) => entry.userId === currentCm.userId)
        ? [
            {
              code: currentCm.code,
              name: currentCm.name,
              userId: currentCm.userId,
              department: 'creative_hcm',
              availability: 'normal' as const,
              role: 'creative_manager' as const,
            },
            ...base,
          ]
        : base;

    return withCurrent.map((staff) => {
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
    });
  }, [staffOptions, allTasks, capacityByUserId, task]);

  const quantityFamilyKey = useMemo(
    () => quantityFamily.map((child) => `${child.id}:${child.quantity}`).join('|'),
    [quantityFamily],
  );

  useEffect(() => {
    if (!open || !task) {
      baselineSnapshotRef.current = null;
      setManualChildQtyIds(new Set());
      return;
    }
    // Wait for split family so hydrate + baseline match the fields the user actually sees.
    if (needsSplitFamily && splitFamilyLoading) {
      baselineSnapshotRef.current = null;
      return;
    }
    setManualChildQtyIds(new Set());
    const childQuantities = Object.fromEntries(
      quantityFamily.map((child) => [child.id, child.quantity]),
    );
    form.setFieldsValue({
      description: task.description,
      additionalFactors: task.additionalFactors,
      quantity:
        splitParent || splitChild
          ? (effectiveParentTotal ?? lockedParentTotal ?? task.quantity)
          : task.quantity > 0
            ? task.quantity
            : undefined,
      childQuantities,
      childChangeReasons: {},
      deadline: fromTaskDeadline(getTaskDeadline(task)),
      creativeDeadline: task.creativeDeadline ? fromTaskDeadline(task.creativeDeadline) : null,
      urgency: normalizeTaskUrgencySetting(task.urgency),
      designThinking: task.designThinking,
      technical: task.technical,
      contentProcessing: task.contentProcessing,
      staffUserId: resolveWholeAssignStaff(task)[0]?.userId ?? task.staff[0]?.userId ?? undefined,
      cmUserId: task.creativeManager?.userId ?? task.staff[0]?.userId ?? undefined,
      staffNote: task.staffNote || task.cmNote || '',
      changeReason: undefined,
      newChildren: undefined,
    });
    baselineSnapshotRef.current = snapshotEditFormValues(form.getFieldsValue(true));
    // quantityFamilyKey: stable content fingerprint (avoid reset on new [] identity each render)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally omit quantityFamily array identity
  }, [
    open,
    task,
    form,
    quantityFamilyKey,
    lockedParentTotal,
    effectiveParentTotal,
    splitParent,
    splitChild,
    needsSplitFamily,
    splitFamilyLoading,
  ]);

  const resetAndClose = () => {
    baselineSnapshotRef.current = null;
    form.resetFields();
    onClose();
  };

  const hasUnsavedEditChanges = () => {
    if (!canEdit || !baselineSnapshotRef.current) return false;
    return snapshotEditFormValues(form.getFieldsValue(true)) !== baselineSnapshotRef.current;
  };

  const handleCloseRequest = () => {
    if (isPending) return;
    if (hasUnsavedEditChanges()) {
      openConfirmModal({
        title: 'Discard edits?',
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

  const redistributeParentDelta = (nextParentQty: number) => {
    if (quantityFamily.length === 0) return;
    const currentRows = quantityFamily.map((child) => {
      const fromForm = form.getFieldValue(['childQuantities', child.id]);
      const qty = fromForm != null ? Number(fromForm) : child.quantity;
      return { ...child, quantity: Number.isFinite(qty) ? qty : 0 };
    });
    const currentSum = sumSplitChildrenQuantity(currentRows);
    const delta = nextParentQty - currentSum;
    if (Math.abs(delta) < 1e-6) return;
    const primary = pickPrimaryEditableSplitChild(currentRows);
    if (!primary) return;
    const nextPrimary = primary.quantity + delta;
    if (nextPrimary <= 0) return;
    form.setFieldValue(['childQuantities', primary.id], nextPrimary);
  };

  const clearRevertedChildReasons = (quantities: Record<string, number> | undefined) => {
    if (!quantities) return;
    const nextReasons = {
      ...(form.getFieldValue('childChangeReasons') as EditFormValues['childChangeReasons']),
    };
    let changed = false;
    for (const [id, qty] of Object.entries(quantities)) {
      const original = quantityFamily.find((child) => child.id === id);
      if (!original || !Number.isFinite(Number(qty))) continue;
      if (Math.abs(Number(qty) - original.quantity) < 1e-6 && nextReasons?.[id]) {
        nextReasons[id] = undefined;
        changed = true;
      }
    }
    if (changed) form.setFieldValue('childChangeReasons', nextReasons);
  };

  const handleFormValuesChange = (changed: Partial<EditFormValues>) => {
    if (changed.childQuantities) {
      clearRevertedChildReasons(changed.childQuantities);
      // Programmatic redistribute uses setFieldValue (no onValuesChange) — only user edits land here.
      setManualChildQtyIds((prev) => {
        const next = new Set(prev);
        for (const [id, qty] of Object.entries(changed.childQuantities ?? {})) {
          const original = quantityFamily.find((child) => child.id === id);
          if (!original || !Number.isFinite(Number(qty))) continue;
          if (Math.abs(Number(qty) - original.quantity) > 1e-6) next.add(id);
          else next.delete(id);
        }
        return next;
      });
    }
    if ((!splitParent && !splitChild) || !canEditSplitTotal) return;
    if (changed.quantity != null && Number.isFinite(Number(changed.quantity))) {
      redistributeParentDelta(Number(changed.quantity));
      // Parent redistribute may dirty/revert sibling SLs — sync reason visibility.
      clearRevertedChildReasons(form.getFieldValue('childQuantities'));
    }
  };

  const handleSubmit = async () => {
    if (!task || !canEdit) return;
    let values: EditFormValues;
    try {
      values = await form.validateFields();
    } catch {
      message.warning('Please fix missing or invalid fields in the form.');
      return;
    }

    const nextChildQuantities =
      quantityFamily.length > 0
        ? quantityFamily.map((child) => ({
            id: child.id,
            quantity: Number(values.childQuantities?.[child.id] ?? child.quantity),
          }))
        : [];

    const changedChildQuantities = nextChildQuantities.filter((row) => {
      const original = quantityFamily.find((child) => child.id === row.id);
      return original != null && Math.abs(row.quantity - original.quantity) > 1e-6;
    });

    const baselineParentQty = effectiveParentTotal ?? lockedParentTotal;
    const projectedParentQty =
      canEditSplitTotal && values.quantity != null && Number.isFinite(Number(values.quantity))
        ? Number(values.quantity)
        : (baselineParentQty ??
          sumSplitChildrenQuantity(
            nextChildQuantities.map((row) => ({ ...task, quantity: row.quantity })),
          ));

    const newChildren = (values.newChildren ?? []).filter(
      (row) =>
        (row.description ?? '').trim() ||
        (row.name ?? '').trim() ||
        (row.quantity ?? 0) > 0 ||
        row.asQa,
    );
    for (const row of newChildren) {
      if (row.asQa && (row.qaLevel == null || row.qaLevel < 1 || row.qaLevel > 5)) {
        message.warning('Select a QA level (1–5) for the QA subtask.');
        return;
      }
    }
    const newChildSum = newChildren.reduce((sum, row) => {
      if (row.asQa) return sum;
      return sum + (Number(row.quantity) || 0);
    }, 0);
    const existingSum = quantityFamily.reduce((sum, child) => {
      if (isQaSplitChildTask(child)) return sum;
      const row = nextChildQuantities.find((entry) => entry.id === child.id);
      return sum + (Number(row?.quantity ?? child.quantity) || 0);
    }, 0);
    if (quantityFamily.length > 0 && existingSum + newChildSum > projectedParentQty) {
      const overMsg = `Part SL total (${existingSum + newChildSum}) cannot exceed parent SL (${projectedParentQty})`;
      form.setFields([{ name: 'newChildren', errors: [overMsg] }]);
      message.warning(overMsg);
      return;
    }

    const parentQtyChanged =
      quantityFamily.length > 0 &&
      baselineParentQty != null &&
      Math.abs(projectedParentQty - baselineParentQty) > 1e-6;

    const wholeQtyChanged =
      quantityFamily.length === 0 &&
      values.quantity != null &&
      Number.isFinite(Number(values.quantity)) &&
      Math.abs(Number(values.quantity) - task.quantity) > 1e-6;

    const splitQtyPayload =
      quantityFamily.length > 0
        ? {
            ...(canEditSplitTotal &&
            splitParent &&
            (parentQtyChanged || changedChildQuantities.length > 0)
              ? { quantity: projectedParentQty }
              : {}),
            ...(changedChildQuantities.length > 0 || (splitParent && parentQtyChanged)
              ? {
                  childQuantities:
                    changedChildQuantities.length > 0
                      ? changedChildQuantities
                      : nextChildQuantities,
                }
              : {}),
          }
        : { quantity: values.quantity };

    const currentCmId = task.creativeManager?.userId ?? task.staff[0]?.userId ?? undefined;
    const cmChanged = canReassignCm && values.cmUserId && values.cmUserId !== currentCmId;

    const staffChanged =
      canReassign &&
      values.staffUserId &&
      values.staffUserId !==
        (resolveWholeAssignStaff(task)[0]?.userId ?? task.staff[0]?.userId ?? undefined);

    // Same audit gate as BE: SL (tổng / phần), thêm con, hoặc đổi người → bắt lý do.
    // Parent SL tổng → only global «Lý do thay đổi» (auto-redistributed children do not need a 2nd reason).
    const needsGlobalChangeReason =
      staffChanged ||
      cmChanged ||
      newChildren.length > 0 ||
      (splitParent && parentQtyChanged) ||
      wholeQtyChanged;

    const manuallyChangedChildQuantities = changedChildQuantities.filter((row) =>
      manualChildQtyIds.has(row.id),
    );
    const missingChildReasons = manuallyChangedChildQuantities.filter(
      (row) => !(values.childChangeReasons?.[row.id] ?? '').trim(),
    );
    if (missingChildReasons.length > 0) {
      form.setFields(
        missingChildReasons.map((row) => ({
          name: ['childChangeReasons', row.id],
          errors: ['Enter an SL change reason'],
        })),
      );
      message.warning('Enter an SL change reason for each edited subtask.');
      return;
    }

    const childReasonParts = manuallyChangedChildQuantities
      .map((row) => {
        const child = quantityFamily.find((entry) => entry.id === row.id);
        const label = child?.taskCode ?? row.id;
        const reason = (values.childChangeReasons?.[row.id] ?? '').trim();
        return reason ? `${label}: ${reason}` : '';
      })
      .filter(Boolean);

    if (needsGlobalChangeReason && !(values.changeReason ?? '').trim()) {
      form.setFields([{ name: 'changeReason', errors: ['Enter a change reason'] }]);
      message.warning('Enter a change reason, then click Save.');
      return;
    }

    const mergedChangeReason = [(values.changeReason ?? '').trim(), ...childReasonParts]
      .filter(Boolean)
      .join(' · ');
    const needsChangeReason = needsGlobalChangeReason || manuallyChangedChildQuantities.length > 0;

    let creativeDeadlinePayload: string | undefined;
    if (canEditCreativeDl) {
      if (values.creativeDeadline?.isValid()) {
        const next = toTaskDeadline(values.creativeDeadline);
        const prev = task.creativeDeadline;
        const same =
          prev != null &&
          fromTaskDeadline(prev).format('YYYY-MM-DD HH:mm:ss') ===
            values.creativeDeadline.format('YYYY-MM-DD HH:mm:ss');
        if (!same) creativeDeadlinePayload = next;
      } else if (values.creativeDeadline === null && task.creativeDeadline) {
        creativeDeadlinePayload = '';
      }
    }

    mutate(
      {
        id: task.id,
        payload: {
          description: values.description,
          additionalFactors: values.additionalFactors,
          ...splitQtyPayload,
          ...(newChildren.length > 0
            ? {
                addSubtasks: newChildren.map((row) => {
                  const creativeDeadline = row.creativeDeadline?.isValid()
                    ? toTaskDeadline(row.creativeDeadline)
                    : undefined;
                  return row.asQa
                    ? {
                        name: 'QA',
                        description: (row.description ?? '').trim(),
                        quantity: Number(row.quantity) || 0,
                        staffUserId: (row.staffUserId ?? '').trim() || undefined,
                        creativeDeadline,
                        isQa: true,
                        qaLevel: row.qaLevel,
                      }
                    : {
                        name: (row.name ?? '').trim() || defaultSplitChildName(task.taskName),
                        description: (row.description ?? '').trim(),
                        quantity: Number(row.quantity) || 0,
                        staffUserId: (row.staffUserId ?? '').trim() || undefined,
                        creativeDeadline,
                      };
                }),
              }
            : {}),
          ...(canEditSchedule
            ? {
                deadline: values.deadline?.isValid() ? toTaskDeadline(values.deadline) : undefined,
                urgency: values.urgency,
              }
            : {}),
          ...(creativeDeadlinePayload !== undefined
            ? { creativeDeadline: creativeDeadlinePayload }
            : {}),
          ...(canEditLevel && !levelLocked
            ? {
                designThinking: values.designThinking,
                technical: values.technical,
                contentProcessing: values.contentProcessing,
              }
            : {}),
          cmUserId: cmChanged ? values.cmUserId : undefined,
          staffUserId: staffChanged ? values.staffUserId : undefined,
          staffNote: values.staffNote,
          ...(needsChangeReason ? { changeReason: mergedChangeReason } : {}),
        },
      },
      { onSuccess: resetAndClose },
    );
  };

  const openChildQtyLocked = Boolean(splitChild && task && isSplitChildQuantityLocked(task));
  const openChildQtyDirty = Boolean(splitChild && task && dirtyExistingChildIds.has(task.id));

  const drawerTitle = (
    <div className={styles.header}>
      <div className={styles.headerTop}>
        <span className={styles.iconWrap} aria-hidden>
          <img
            className={styles.iconImage}
            src="/assets/icons/icon-edit-02-line.svg"
            alt=""
            width={22}
            height={22}
          />
        </span>
        <h2 className={styles.title}>{canEdit ? 'Edit / split task' : 'View task'}</h2>
      </div>
      {task ? (
        <>
          <p className={styles.caption}>
            {task.taskCode} · {task.taskName}
            {task.projectName ? ` · ${task.projectName}` : ''}
          </p>
          <div className={styles.people}>
            {task.projectManager.name ? (
              <span className={styles.person}>
                <RoleInitialsAvatar name={task.projectManager.name} role="pm" size={20} />
                <span className={styles.personName}>{task.projectManager.name}</span>
                <span className={styles.personRole}>PM</span>
              </span>
            ) : null}
            {task.creativeManager?.name ? (
              <span className={styles.person}>
                <RoleInitialsAvatar name={task.creativeManager.name} role="cm" size={20} />
                <span className={styles.personName}>{task.creativeManager.name}</span>
                <span className={styles.personRole}>CM</span>
              </span>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );

  return (
    <Drawer
      title={drawerTitle}
      open={open}
      onClose={handleCloseRequest}
      width={440}
      destroyOnHidden
      maskClosable={!isPending}
      rootClassName={styles.drawerRoot}
      classNames={{
        wrapper: styles.drawerWrapper,
        section: styles.drawer,
      }}
      footer={
        <div className={styles.footer}>
          <Button className={styles.cancelBtn} onClick={handleCloseRequest} disabled={isPending}>
            {canEdit ? 'Cancel' : 'Close'}
          </Button>
          {canEdit ? (
            <Button
              type="primary"
              className={styles.submitBtn}
              loading={isPending}
              disabled={!allocationWithinParent}
              onClick={() => void handleSubmit()}
            >
              Save changes
            </Button>
          ) : null}
        </div>
      }
    >
      {task ? (
        <div className={styles.body}>
          <div className={styles.summary}>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statLabel}>
                  {splitChild ? 'Part SL' : splitParent ? 'Total SL' : 'SL'}
                </span>
                <p className={styles.statValue}>
                  {splitParent
                    ? (parentTotalFromForm ?? headerQuantity ?? '—')
                    : headerQuantity != null
                      ? headerQuantity
                      : '—'}
                </p>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Deadline PM</span>
                <p className={styles.statValue}>{pmDeadlineLabel}</p>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Creative DL</span>
                <p className={styles.statValue}>{creativeDeadlineLabel}</p>
              </div>
            </div>
            <div className={styles.tags}>
              {splitParent ? (
                <span className={styles.splitTag}>{SPLIT_PARENT_BADGE_LABEL}</span>
              ) : null}
              {splitChild ? (
                <span className={styles.splitTag}>{SPLIT_CHILD_BADGE_LABEL}</span>
              ) : null}
              {urgencyDisplay ? (
                <span className={`${styles.urgencyTag} ${URGENCY_TAG_CLASS[urgencyDisplay]}`}>
                  {SUMMARY_URGENCY_LABELS[urgencyDisplay]}
                </span>
              ) : null}
              <span className={styles.levelTag}>Level {computedLevel ?? task.level ?? '—'}</span>
              {splitChild && task.parentTaskId ? (
                <Link
                  className={styles.parentLink}
                  to={buildMyTaskDetailPath(task.parentTaskId, { from: task.id })}
                >
                  Parent task · {inferParentTaskCodeFromSplit(task.taskCode) ?? 'open'}
                </Link>
              ) : null}
            </div>
          </div>

          {!canEdit ? <Alert type="warning" showIcon message={readOnlyMessage} /> : null}

          <Form
            form={form}
            layout="vertical"
            disabled={!canEdit || isPending}
            className={styles.form}
            scrollToFirstError={{ behavior: 'smooth', block: 'center' }}
            onValuesChange={handleFormValuesChange}
          >
            <div className={styles.section}>
              {splitChild ? (
                <div className={styles.splitStack}>
                  <div className={styles.sectionHead}>
                    <p className={styles.sectionTitle}>Split task</p>
                    {parentTotalFromForm != null ? (
                      <span
                        className={`${styles.splitBadge} ${
                          allocationWithinParent ? '' : styles.splitBadgeWarn
                        }`}
                      >
                        {allocatedFromForm} / {parentTotalFromForm}
                        {allocationWithinParent ? '' : ' · over'}
                      </span>
                    ) : null}
                  </div>
                  <p className={styles.sectionHint}>
                    Edit only this part&apos;s SL / Staff. Manage all subtasks on{' '}
                    {task.parentTaskId ? (
                      <Link to={buildMyTaskDetailPath(task.parentTaskId, { from: task.id })}>
                        parent task
                      </Link>
                    ) : (
                      'parent task'
                    )}
                    .
                  </p>
                  {!allocationWithinParent ? (
                    <Alert
                      type="warning"
                      showIcon
                      className={pipelineStyles.banner}
                      message="Part SL total exceeds parent SL"
                    />
                  ) : null}
                  <Form.Item
                    name={['childQuantities', task.id]}
                    label="This part SL"
                    rules={
                      openChildQtyLocked
                        ? undefined
                        : [{ required: true, message: 'Enter SL' }, nonNegativeWholeQuantityRule]
                    }
                    extra={
                      openChildQtyLocked ? 'Finished / cancelled subtask — SL locked.' : undefined
                    }
                  >
                    <InputNumber
                      min={openChildQtyLocked ? undefined : 0}
                      precision={openChildQtyLocked ? undefined : 0}
                      step={1}
                      style={{ width: '100%' }}
                      disabled={!canEditChildQty || openChildQtyLocked || isPending}
                      aria-label={`SL ${task.taskCode}`}
                    />
                  </Form.Item>
                  {openChildQtyDirty && canEditChildQty ? (
                    <Form.Item
                      name={['childChangeReasons', task.id]}
                      rules={[{ required: true, message: 'Enter an SL change reason' }]}
                    >
                      <Input
                        placeholder="SL change reason (required)"
                        disabled={isPending}
                        aria-label={`SL change reason for ${task.taskCode}`}
                      />
                    </Form.Item>
                  ) : null}
                </div>
              ) : splitParent ? (
                <div className={styles.splitStack}>
                  <div className={styles.sectionHead}>
                    <p className={styles.sectionTitle}>Split task</p>
                    <span
                      className={`${styles.splitBadge} ${
                        allocationWithinParent ? '' : styles.splitBadgeWarn
                      }`}
                    >
                      {allocatedFromForm} / {parentTotalFromForm}
                      {allocationWithinParent
                        ? allocatedFromForm === parentTotalFromForm
                          ? ' · Fully allocated'
                          : ''
                        : ' · over'}
                    </span>
                  </div>
                  <p className={styles.sectionHint}>
                    {canEditSplitTotal
                      ? 'Part SL total (excluding QA) must not exceed parent SL. Finished / cancelled parts are locked.'
                      : canEditChildQty
                        ? 'Total SL is edited by the task creator or Admin. Any role except Staff can edit open part SL; scope total excludes QA.'
                        : 'Total SL is edited by the task creator or Admin. Part quantities are view-only.'}
                  </p>
                  <Form.Item
                    name="quantity"
                    label="Total SL"
                    rules={[{ required: true, message: 'Enter total SL' }, wholeTaskQuantityRule]}
                    extra={
                      canEditSplitTotal
                        ? undefined
                        : 'CM cannot edit total SL. Only the task creator (PM) or Admin can.'
                    }
                  >
                    <InputNumber
                      min={1}
                      precision={0}
                      step={1}
                      style={{ width: '100%' }}
                      controls={canEditSplitTotal && canEdit && !isPending}
                      disabled={!canEdit || !canEditSplitTotal || isPending}
                      aria-label="Total SL"
                    />
                  </Form.Item>
                  {!allocationWithinParent ? (
                    <Alert
                      type="warning"
                      showIcon
                      className={pipelineStyles.banner}
                      message="Part SL total exceeds parent SL"
                    />
                  ) : null}
                  {splitFamilyLoading ? (
                    <Alert
                      type="info"
                      showIcon
                      className={pipelineStyles.banner}
                      message="Loading subtasks…"
                    />
                  ) : quantityFamily.length > 0 ? (
                    <>
                      <div className={styles.childList}>
                        {quantityFamily.map((child, index) => {
                          const qtyLocked = isSplitChildQuantityLocked(child);
                          const isQaChild = isQaSplitChildTask(child);
                          const qtyDirty = dirtyExistingChildIds.has(child.id);
                          const showChildReason =
                            qtyDirty && canEditChildQty && manualChildQtyIds.has(child.id);
                          const staffName = child.staff[0]?.name;
                          return (
                            <div key={child.id}>
                              <div className={styles.childRow}>
                                <RoleInitialsAvatar
                                  name={staffName || child.taskName}
                                  role="member"
                                  size={24}
                                />
                                <div className={styles.childInfo}>
                                  <p className={styles.childTitle}>
                                    {index + 1}. {isQaChild ? `QA ${child.level}` : child.taskName}
                                    {isQaChild ? (
                                      <span className={pipelineStyles.qaChip}>
                                        {' '}
                                        QA · separate SL
                                      </span>
                                    ) : null}
                                  </p>
                                  <p className={styles.childSub}>
                                    {child.taskCode}
                                    {staffName ? ` · ${staffName}` : ''}
                                  </p>
                                  <TaskConfirmationBadge
                                    status={child.staffConfirmation}
                                    completionPercent={child.completionPercent}
                                    pmEvaluation={child.pmEvaluation}
                                    className={styles.childStatus}
                                  />
                                </div>
                                <div className={pipelineStyles.allocationQty}>
                                  <Form.Item
                                    name={['childQuantities', child.id]}
                                    rules={
                                      qtyLocked
                                        ? undefined
                                        : [
                                            { required: true, message: 'Enter SL' },
                                            nonNegativeWholeQuantityRule,
                                          ]
                                    }
                                  >
                                    <InputNumber
                                      min={qtyLocked ? undefined : 0}
                                      precision={qtyLocked ? undefined : 0}
                                      step={1}
                                      style={{ width: '100%' }}
                                      disabled={!canEditChildQty || qtyLocked || isPending}
                                      aria-label={`SL ${child.taskCode}`}
                                    />
                                  </Form.Item>
                                </div>
                                <Link
                                  className={styles.childLink}
                                  to={buildMyTaskDetailPath(child.id)}
                                >
                                  Details
                                </Link>
                              </div>
                              {showChildReason ? (
                                <Form.Item
                                  name={['childChangeReasons', child.id]}
                                  className={pipelineStyles.childChangeReason}
                                  rules={[{ required: true, message: 'Enter an SL change reason' }]}
                                >
                                  <Input
                                    size="small"
                                    placeholder="SL change reason (required)"
                                    disabled={isPending}
                                    aria-label={`SL change reason for ${child.taskCode}`}
                                  />
                                </Form.Item>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                      {canAddSplitChild ? (
                        <div className={pipelineStyles.newChildrenBlock}>
                          <Form.List name="newChildren">
                            {(fields, { add, remove }) => (
                              <div className={pipelineStyles.formSectionStack}>
                                {fields.map((field, index) => {
                                  const asQa = Boolean(watchedNewChildren?.[field.name]?.asQa);
                                  return (
                                    <div
                                      className={pipelineStyles.subtaskCardCompact}
                                      key={field.key}
                                    >
                                      <div className={pipelineStyles.subtaskHeader}>
                                        <span>
                                          New subtask {index + 1}
                                          {asQa ? ' · QA' : ''}
                                        </span>
                                        <Button
                                          type="link"
                                          danger
                                          size="small"
                                          onClick={() => remove(field.name)}
                                        >
                                          Remove
                                        </Button>
                                      </div>
                                      <Form.Item
                                        name={[field.name, 'asQa']}
                                        valuePropName="checked"
                                        className={pipelineStyles.qaCheckboxItem}
                                      >
                                        <Checkbox
                                          onChange={(event) => {
                                            if (event.target.checked) {
                                              form.setFieldValue(
                                                ['newChildren', field.name, 'name'],
                                                'QA',
                                              );
                                            } else {
                                              form.setFieldValue(
                                                ['newChildren', field.name, 'name'],
                                                defaultSplitChildName(task.taskName),
                                              );
                                              form.setFieldValue(
                                                ['newChildren', field.name, 'qaLevel'],
                                                undefined,
                                              );
                                            }
                                          }}
                                        >
                                          QA task (re-QA another person&apos;s slides / parts)
                                        </Checkbox>
                                      </Form.Item>
                                      {asQa ? (
                                        <Form.Item
                                          name={[field.name, 'qaLevel']}
                                          label="QA type"
                                          rules={[{ required: true, message: 'Select QA 1–5' }]}
                                          extra="Child task type = QA. QA SL does not count toward parent total SL."
                                        >
                                          <Select
                                            placeholder="Select QA 1 / 2 / …"
                                            options={
                                              qaLevelOptions.length > 0
                                                ? qaLevelOptions
                                                : [1, 2, 3, 4, 5].map((level) => ({
                                                    value: level,
                                                    label: `QA ${level}`,
                                                  }))
                                            }
                                          />
                                        </Form.Item>
                                      ) : (
                                        <Form.Item name={[field.name, 'name']} label="Name">
                                          <Input
                                            placeholder={
                                              defaultSplitChildName(task.taskName) || 'Task name'
                                            }
                                          />
                                        </Form.Item>
                                      )}
                                      <Form.Item
                                        name={[field.name, 'description']}
                                        label="Brief"
                                        rules={[{ required: true, message: 'Enter a brief' }]}
                                      >
                                        <Input.TextArea
                                          rows={2}
                                          placeholder={
                                            asQa
                                              ? 'QA brief (slides / parts to check)…'
                                              : 'Brief for this subtask…'
                                          }
                                        />
                                      </Form.Item>
                                      <div className={pipelineStyles.splitAssignRow}>
                                        <Form.Item
                                          name={[field.name, 'staffUserId']}
                                          label="Assign to"
                                          className={pipelineStyles.splitAssignStaff}
                                        >
                                          <Select
                                            showSearch
                                            allowClear
                                            optionFilterProp="label"
                                            placeholder="Staff unassigned"
                                            options={staffSelectOptions}
                                            {...STAFF_SELECT_POPUP_PROPS}
                                            optionRender={(option) => {
                                              const data =
                                                option.data as (typeof staffSelectOptions)[number];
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
                                        <Form.Item
                                          name={[field.name, 'quantity']}
                                          label={asQa ? 'QA SL (separate)' : 'Quantity'}
                                          className={pipelineStyles.splitAssignQty}
                                          rules={[nonNegativeWholeQuantityRule]}
                                        >
                                          <InputNumber
                                            min={0}
                                            precision={0}
                                            step={1}
                                            style={{ width: '100%' }}
                                          />
                                        </Form.Item>
                                      </div>
                                      <Form.Item
                                        name={[field.name, 'creativeDeadline']}
                                        label={
                                          <CreativeDeadlineFieldLabel>
                                            Creative deadline
                                          </CreativeDeadlineFieldLabel>
                                        }
                                        extra={
                                          <CreativeDeadlineFieldExtra
                                            afterPm={isCreativeDeadlineAfterPmDeadline(
                                              watchedNewChildren?.[field.name]?.creativeDeadline,
                                              pmDeadlineLimit,
                                            )}
                                            base="Leave blank to use the parent deadline."
                                          />
                                        }
                                      >
                                        <DatePicker
                                          showTime={{
                                            format: 'HH:mm',
                                            defaultValue: dayjs().second(0).millisecond(0),
                                          }}
                                          format={DATETIME_SHORT_FORMAT}
                                          style={{ width: '100%' }}
                                          allowClear
                                          disabled={!canEdit || isPending}
                                          showNow={false}
                                        />
                                      </Form.Item>
                                    </div>
                                  );
                                })}
                                <Button
                                  type="dashed"
                                  block
                                  className={styles.addChildBtn}
                                  onClick={() => {
                                    const defaultCreative = watchedCreativeDeadline?.isValid()
                                      ? watchedCreativeDeadline
                                      : task.creativeDeadline
                                        ? fromTaskDeadline(task.creativeDeadline)
                                        : undefined;
                                    add({
                                      name: defaultSplitChildName(task.taskName),
                                      quantity: 0,
                                      description: '',
                                      asQa: false,
                                      creativeDeadline: defaultCreative,
                                    });
                                  }}
                                >
                                  + Add subtask
                                </Button>
                                {(watchedNewChildren?.length ?? 0) === 0 ? (
                                  <p className={styles.sectionHint}>
                                    {Math.max(0, parentTotalFromForm - allocatedFromForm)} SL
                                    remaining in scope. Tick QA on a new subtask for separate SL
                                    (does not deduct from total SL).
                                  </p>
                                ) : null}
                              </div>
                            )}
                          </Form.List>
                          {(watchedNewChildren?.length ?? 0) > 0 ? (
                            <Form.Item
                              name="changeReason"
                              label="Add / change reason"
                              rules={[{ required: true, message: 'Enter a change reason' }]}
                              extra="Required when adding a subtask. Then click Save changes at the bottom of the drawer."
                            >
                              <Input.TextArea
                                rows={2}
                                placeholder="e.g. add remaining scope for another Staff"
                              />
                            </Form.Item>
                          ) : null}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <Alert
                      type="warning"
                      showIcon
                      className={pipelineStyles.banner}
                      message={splitFamilyError ? 'Could not load subtasks' : 'No subtasks yet'}
                      description="Close and reopen the drawer, or open each subtask from My Tasks."
                    />
                  )}
                </div>
              ) : (
                <div className={pipelineStyles.formSectionStack}>
                  <CreativeAssignModeSection task={task} allTasks={allTasks} />
                  <Form.Item
                    name="quantity"
                    label="Quantity"
                    rules={
                      quantityRequired
                        ? [{ required: true, message: 'CM enters quantity' }, wholeTaskQuantityRule]
                        : canEditAwaitingParentQuantity
                          ? [wholeTaskQuantityRule]
                          : undefined
                    }
                    extra={
                      stage === 'awaiting_cm' || stage === 'awaiting_ch'
                        ? canEditAwaitingParentQuantity
                          ? 'You can edit total SL (task creator or Admin).'
                          : 'Parent SL can only be edited by the task creator or Admin.'
                        : quantityRequired
                          ? 'Creative task: CM enters / adjusts quantity.'
                          : 'CM will enter quantity when assigning Staff.'
                    }
                  >
                    <InputNumber
                      min={1}
                      precision={0}
                      step={1}
                      style={{ width: '100%' }}
                      controls={canEdit && !isPending && !quantityLockedOnAwaiting}
                      disabled={!canEdit || isPending || quantityLockedOnAwaiting}
                      aria-label="Quantity"
                    />
                  </Form.Item>
                </div>
              )}
            </div>

            {canReassign ? (
              <div className={styles.section}>
                <p className={styles.sectionTitle}>Change assigned Staff</p>
                <Form.Item
                  name="staffUserId"
                  label="Creative Staff"
                  extra={
                    <>
                      {periodNote}
                      <br />
                      Changing Staff resets confirmation and sends a new-task notification. You can
                      assign while Overloaded; capacity reflects actual load (may exceed 100%).
                      {capacityLoading ? ' Loading capacity…' : null}
                    </>
                  }
                >
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={staffSelectOptions}
                    {...STAFF_SELECT_POPUP_PROPS}
                    optionRender={(option) => {
                      const data = option.data as {
                        staff: (typeof staffSelectOptions)[number]['staff'];
                        activeCount: number;
                        capacityPercent: number;
                        availability: (typeof staffSelectOptions)[number]['availability'];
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
              </div>
            ) : null}

            {canReassignCm ? (
              <div className={styles.section}>
                <p className={styles.sectionTitle}>Change Creative Manager</p>
                <Form.Item
                  name="cmUserId"
                  label="Creative Manager"
                  rules={[{ required: true, message: 'Select a Creative Manager' }]}
                  extra="Only available while the task is awaiting CM Staff assignment."
                >
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={cmSelectOptions}
                    {...STAFF_SELECT_POPUP_PROPS}
                    optionRender={(option) => {
                      const data = option.data as {
                        staff: (typeof cmSelectOptions)[number]['staff'];
                        activeCount: number;
                        capacityPercent: number;
                        availability: (typeof cmSelectOptions)[number]['availability'];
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
              </div>
            ) : null}

            <div className={styles.section}>
              <p className={styles.sectionTitle}>Content</p>
              <div className={pipelineStyles.formSectionStack}>
                <Form.Item name="description" label="Brief / description">
                  <Input.TextArea rows={3} />
                </Form.Item>
                <Form.Item name="additionalFactors" label="Additional factors">
                  <Input.TextArea rows={2} />
                </Form.Item>
                <Form.Item name="staffNote" label="Note">
                  <Input.TextArea rows={2} />
                </Form.Item>
                {(watchedNewChildren?.length ?? 0) === 0 ? (
                  <Form.Item
                    name="changeReason"
                    label="Change reason"
                    extra="Required when changing total SL, adding a subtask, or changing assignees. Only manual part-SL edits need a reason under that SL field."
                  >
                    <Input.TextArea
                      rows={2}
                      placeholder="e.g. reduce total SL per new brief / change assignee"
                    />
                  </Form.Item>
                ) : null}
              </div>
            </div>

            <div className={styles.section}>
              <p className={styles.sectionTitle}>Schedule</p>
              <div className={pipelineStyles.formSectionStack}>
                <div className={pipelineStyles.deadlineRow}>
                  <Form.Item
                    name="deadline"
                    label="PM deadline"
                    className={pipelineStyles.deadlineField}
                    rules={
                      canEditSchedule
                        ? [{ required: true, message: 'Select PM deadline' }]
                        : undefined
                    }
                    extra={!canEditSchedule ? 'Only Admin / PM can edit.' : undefined}
                  >
                    <DatePicker
                      showTime={{
                        format: 'HH:mm',
                        defaultValue: dayjs().second(0).millisecond(0),
                      }}
                      format={DATETIME_SHORT_FORMAT}
                      style={{ width: '100%' }}
                      allowClear={false}
                      disabled={!canEdit || !canEditSchedule}
                      showNow={false}
                    />
                  </Form.Item>
                  <Form.Item
                    name="creativeDeadline"
                    label={
                      <CreativeDeadlineFieldLabel>Creative deadline</CreativeDeadlineFieldLabel>
                    }
                    className={pipelineStyles.deadlineField}
                    extra={
                      !canEditCreativeDl ? (
                        role === ROLES.CREATIVE_MANAGER ? (
                          'CM can edit the creative deadline only after Staff assignment.'
                        ) : (
                          CREATIVE_DEADLINE_META_EDIT_HINT
                        )
                      ) : (
                        <CreativeDeadlineFieldExtra afterPm={creativeAfterPm} />
                      )
                    }
                  >
                    <DatePicker
                      showTime={{
                        format: 'HH:mm',
                        defaultValue: dayjs().second(0).millisecond(0),
                      }}
                      format={DATETIME_SHORT_FORMAT}
                      style={{ width: '100%' }}
                      allowClear={canEditCreativeDl}
                      disabled={!canEdit || !canEditCreativeDl}
                      placeholder="Internal"
                      showNow={false}
                    />
                  </Form.Item>
                </div>

                {canEditSchedule ? (
                  <Form.Item
                    name="urgency"
                    label="Urgency"
                    className={pipelineStyles.urgencyField}
                    rules={[{ required: true, message: 'Select urgency' }]}
                  >
                    <TaskUrgencySelect />
                  </Form.Item>
                ) : null}
              </div>
            </div>

            <div className={styles.section}>
              <Collapse
                ghost
                className={pipelineStyles.secondaryPanel}
                items={[
                  {
                    key: 'level',
                    label: (
                      <span className={styles.sectionTitle} style={{ margin: 0 }}>
                        Difficulty classification / Level · {computedLevel ?? '—'}
                      </span>
                    ),
                    children: (
                      <div className={pipelineStyles.formSectionStack}>
                        {levelLocked ? (
                          <Alert
                            type="info"
                            showIcon
                            className={pipelineStyles.banner}
                            message="Staff has confirmed. Level cannot be changed."
                          />
                        ) : null}
                        {!canEditLevel && !levelLocked ? (
                          <Alert
                            type="info"
                            showIcon
                            className={pipelineStyles.banner}
                            message="Creative Manager cannot change Level. Admin, Creative Head, or Head can."
                          />
                        ) : null}
                        <Form.Item
                          name="designThinking"
                          label={MY_TASK_COLUMN_HEADERS.designThinking}
                        >
                          <ClassificationScale
                            disabled={!canEdit || !canEditLevel || levelLocked}
                          />
                        </Form.Item>
                        <Form.Item name="technical" label={MY_TASK_COLUMN_HEADERS.technical}>
                          <ClassificationScale
                            disabled={!canEdit || !canEditLevel || levelLocked}
                          />
                        </Form.Item>
                        <Form.Item
                          name="contentProcessing"
                          label={MY_TASK_COLUMN_HEADERS.contentProcessing}
                        >
                          <ClassificationScale
                            disabled={!canEdit || !canEditLevel || levelLocked}
                          />
                        </Form.Item>
                        <div className={pipelineStyles.levelBox}>
                          Level task: {computedLevel ?? '—'}
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          </Form>
        </div>
      ) : null}
    </Drawer>
  );
}
