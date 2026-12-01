import { useEffect, useMemo, useState } from 'react';
import { Alert, message, Segmented } from 'antd';
import classNames from 'classnames';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from 'use-debounce';
import dayjs from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { ROLES } from '@/config/permissions';
import controlStyles from '@/shared/ui/ControlChrome/ControlChrome.module.scss';
import { AssignTaskModal } from '../AssignTaskModal/AssignTaskModal';
import { CreativeEditDrawer } from '../creativePipeline/CreativeEditDrawer';
import { EvaluateTaskModal } from '../EvaluateTaskModal/EvaluateTaskModal';
import { EditHeadTaskModal } from '../EditHeadTaskModal/EditHeadTaskModal';
import { EditTaskModal } from '../EditTaskModal/EditTaskModal';
import { UpdateTaskStatusModal } from '../UpdateTaskStatusModal/UpdateTaskStatusModal';
import { MyTaskFilters } from '../MyTaskFilters/MyTaskFilters';
import { TaskConfirmationSummaryBar } from '../TaskConfirmationSummaryBar/TaskConfirmationSummaryBar';
import { MyTaskTable } from '../MyTaskTable/MyTaskTable';
import { useDeleteMyTask } from '../../hooks/useDeleteMyTask';
import { useMyTaskColumns } from '../../hooks/useMyTaskColumns';
import { useMyTaskList } from '../../hooks/useMyTaskList';
import { exportMyTasksToCsv } from '../../utils/exportMyTasks';
import { shouldUseCreativePipelineEditDrawer } from '../../utils/creativePipeline';
import { canDeleteTask, canEditTaskMeta } from '../../utils/taskStatusLock';
import {
  computeTaskConfirmationSummary,
  resolveTaskSummaryBucket,
} from '../../utils/taskConfirmationSummary';
import { canEvaluateTaskLayer } from '../../utils/taskEvaluation';
import {
  CM_PROJECT_TASK_SCOPE_HINTS,
  CM_PROJECT_TASK_SCOPE_LABELS,
  CM_PROJECT_TASK_SCOPE_PARAM,
  countCmProjectTaskScopes,
  filterTasksForCmProjectScope,
  filterTasksAssignedToEmployee,
  filterTasksForViewerRole,
  parseCmProjectTaskScope,
  type CmProjectTaskScope,
} from '../../utils/taskListVisibility';
import {
  parseWorkDateParam,
  shouldDefaultWorkDate,
  todayWorkDate,
  WORK_DATE_ALL,
  WORK_DATE_PARAM,
} from '../../utils/taskWorkDate';
import { resolveTaskUrgencyDisplay } from '../../utils/taskUrgency';
import type { MyTask, MyTaskListFilters, TaskCategory } from '../../schemas/task.schema';
import styles from './MyTasksList.module.scss';

interface MyTasksListProps {
  taskCategory: TaskCategory;
  /** Optional class for the flat board (Figma: no nested white card). */
  cardClassName?: string;
}

const formatNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

const parseTimeliness = (value: string | null): MyTaskListFilters['timeliness'] =>
  value === 'completed' || value === 'on_time' || value === 'not_on_time' ? value : undefined;

const parseOutputMetric = (value: string | null): MyTaskListFilters['outputMetric'] =>
  value === 'project_slides' || value === 'creative_da' ? value : undefined;

const resolveWorkDate = (
  searchParams: URLSearchParams,
  taskCategory: TaskCategory,
  defaultTodayEnabled: boolean,
): string | undefined => {
  if (taskCategory !== 'project') return undefined;
  const parsed = parseWorkDateParam(searchParams.get(WORK_DATE_PARAM));
  if (parsed) return parsed;
  if (shouldDefaultWorkDate(searchParams, defaultTodayEnabled)) return todayWorkDate();
  return undefined;
};

const readUrlFilters = (
  searchParams: URLSearchParams,
  taskCategory: TaskCategory,
  defaultTodayEnabled: boolean,
): MyTaskListFilters => {
  const completedMonth = searchParams.get('completedMonth') ?? undefined;
  const hasValidMonth = completedMonth != null && /^\d{4}-\d{2}$/.test(completedMonth);
  const timeliness = parseTimeliness(searchParams.get('timeliness'));
  const outputMonth = searchParams.get('outputMonth') ?? undefined;
  const hasValidOutputMonth = outputMonth != null && /^\d{4}-\d{2}$/.test(outputMonth);
  const outputMetric = parseOutputMetric(searchParams.get('outputMetric'));
  const projectName = searchParams.get('projectName')?.trim() || undefined;
  const search = searchParams.get('search')?.trim() || undefined;
  return {
    taskCategory,
    projectName,
    search,
    timeliness: hasValidMonth ? timeliness : undefined,
    completedMonth: hasValidMonth && timeliness ? completedMonth : undefined,
    outputMetric: hasValidOutputMonth ? outputMetric : undefined,
    outputMonth: hasValidOutputMonth && outputMetric ? outputMonth : undefined,
    workDate: resolveWorkDate(searchParams, taskCategory, defaultTodayEnabled),
  };
};

const writeWorkDateParam = (
  searchParams: URLSearchParams,
  workDate: string | undefined,
  taskCategory: TaskCategory,
) => {
  if (taskCategory !== 'project') {
    searchParams.delete(WORK_DATE_PARAM);
    return;
  }
  if (workDate) {
    searchParams.set(WORK_DATE_PARAM, workDate);
    return;
  }
  searchParams.set(WORK_DATE_PARAM, WORK_DATE_ALL);
};

export function MyTasksList({ taskCategory, cardClassName }: MyTasksListProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { can, role } = usePermission();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const defaultTodayEnabled = taskCategory === 'project' && !can('VIEW_ALL_TASKS');
  const [filters, setFilters] = useState<MyTaskListFilters>(() =>
    readUrlFilters(searchParams, taskCategory, defaultTodayEnabled),
  );
  const [exporting, setExporting] = useState(false);
  const [editingTask, setEditingTask] = useState<MyTask | null>(null);
  const [assigningTask, setAssigningTask] = useState<MyTask | null>(null);
  const [statusTask, setStatusTask] = useState<MyTask | null>(null);
  const [evaluatingTask, setEvaluatingTask] = useState<MyTask | null>(null);
  const [debouncedSearch] = useDebounce(filters.search, 300);
  const { columnDefs } = useMyTaskColumns();
  const canAssign = can('ASSIGN_TASK');
  const canEvaluate = can('EVALUATE_TASK');
  const canDelete = canDeleteTask(role);

  const canEditRow = (task: MyTask) => canEditTaskMeta(task, role, userId);
  const showCmScopeToggle = role === ROLES.CREATIVE_MANAGER && taskCategory === 'project';
  const cmScope = parseCmProjectTaskScope(searchParams.get(CM_PROJECT_TASK_SCOPE_PARAM));

  const editingUsesCreativeDrawer = Boolean(
    editingTask && shouldUseCreativePipelineEditDrawer(editingTask, role, userId),
  );

  useEffect(() => {
    if (taskCategory === 'project' && shouldDefaultWorkDate(searchParams, defaultTodayEnabled)) {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.set(WORK_DATE_PARAM, todayWorkDate());
      setSearchParams(nextSearchParams, { replace: true });
    }
    setFilters((current) => ({
      ...current,
      ...readUrlFilters(searchParams, taskCategory, defaultTodayEnabled),
    }));
  }, [searchParams, setSearchParams, taskCategory, defaultTodayEnabled]);

  useEffect(() => {
    if (showCmScopeToggle) return;
    if (!searchParams.has(CM_PROJECT_TASK_SCOPE_PARAM)) return;
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete(CM_PROJECT_TASK_SCOPE_PARAM);
    setSearchParams(nextSearchParams, { replace: true });
  }, [showCmScopeToggle, searchParams, setSearchParams]);

  const handleCmScopeChange = (nextScope: CmProjectTaskScope) => {
    const nextSearchParams = new URLSearchParams(searchParams);
    if (nextScope === 'received') {
      nextSearchParams.delete(CM_PROJECT_TASK_SCOPE_PARAM);
    } else {
      nextSearchParams.set(CM_PROJECT_TASK_SCOPE_PARAM, nextScope);
    }
    setSearchParams(nextSearchParams, { replace: true });
  };

  const handleFiltersChange = (nextFilters: MyTaskListFilters) => {
    setFilters(nextFilters);
    const nextSearchParams = new URLSearchParams(searchParams);
    if (nextFilters.projectName) {
      nextSearchParams.set('projectName', nextFilters.projectName);
    } else {
      nextSearchParams.delete('projectName');
    }
    if (nextFilters.search) {
      nextSearchParams.set('search', nextFilters.search);
    } else {
      nextSearchParams.delete('search');
    }
    if (nextFilters.timeliness) {
      nextSearchParams.set('timeliness', nextFilters.timeliness);
    } else {
      nextSearchParams.delete('timeliness');
    }
    if (nextFilters.completedMonth) {
      nextSearchParams.set('completedMonth', nextFilters.completedMonth);
    } else {
      nextSearchParams.delete('completedMonth');
    }
    if (nextFilters.outputMetric) {
      nextSearchParams.set('outputMetric', nextFilters.outputMetric);
    } else {
      nextSearchParams.delete('outputMetric');
    }
    if (nextFilters.outputMonth) {
      nextSearchParams.set('outputMonth', nextFilters.outputMonth);
    } else {
      nextSearchParams.delete('outputMonth');
    }
    writeWorkDateParam(nextSearchParams, nextFilters.workDate, taskCategory);
    // Keep CM scope sticky when filters change (search onChange can race tab URL updates).
    if (showCmScopeToggle && cmScope === 'staff') {
      nextSearchParams.set(CM_PROJECT_TASK_SCOPE_PARAM, 'staff');
    } else {
      nextSearchParams.delete(CM_PROJECT_TASK_SCOPE_PARAM);
    }
    setSearchParams(nextSearchParams, { replace: true });
  };

  const handleReset = () => {
    const defaultWorkDate = defaultTodayEnabled ? todayWorkDate() : undefined;
    setFilters({ taskCategory, workDate: defaultWorkDate });
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete('projectName');
    nextSearchParams.delete('search');
    nextSearchParams.delete('timeliness');
    nextSearchParams.delete('completedMonth');
    nextSearchParams.delete('outputMetric');
    nextSearchParams.delete('outputMonth');
    writeWorkDateParam(nextSearchParams, defaultWorkDate, taskCategory);
    setSearchParams(nextSearchParams, { replace: true });
  };

  const queryFilters = useMemo(() => {
    const { otOnly, urgency, ...rest } = filters;
    void otOnly;
    void urgency;
    return { ...rest, taskCategory, search: debouncedSearch };
  }, [filters, taskCategory, debouncedSearch]);

  const { data, isLoading, isError, error } = useMyTaskList(queryFilters);

  const roleFilteredItems = useMemo(() => {
    let items = filterTasksForViewerRole(data?.items ?? [], role, {
      includeSplitChildren: Boolean(filters.projectName),
    });
    // Employee: only assigned tasks (client safety net; mock/API should already scope).
    items = filterTasksAssignedToEmployee(items, role, userId);
    if (filters.otOnly) {
      items = items.filter((task) => Boolean(task.overtimeRequestId));
    }
    return items;
  }, [data?.items, filters.otOnly, filters.projectName, role, userId]);

  const cmScopeCounts = useMemo(
    () => (showCmScopeToggle ? countCmProjectTaskScopes(roleFilteredItems) : null),
    [showCmScopeToggle, roleFilteredItems],
  );

  const scopedItems = useMemo(() => {
    if (!showCmScopeToggle) return roleFilteredItems;
    return filterTasksForCmProjectScope(roleFilteredItems, cmScope);
  }, [showCmScopeToggle, roleFilteredItems, cmScope]);

  const displayItems = useMemo(() => {
    let items = scopedItems;
    if (filters.statusBucket) {
      items = items.filter((task) => resolveTaskSummaryBucket(task) === filters.statusBucket);
    }
    if (filters.urgency) {
      items = items.filter((task) => {
        if (filters.urgency === 'auto') {
          return task.urgency === 'auto' || task.urgency == null;
        }
        return resolveTaskUrgencyDisplay(task) === filters.urgency;
      });
    }
    if (filters.staffName) {
      const needle = filters.staffName.trim().toLowerCase();
      items = items.filter((task) =>
        task.staff?.some((member) => member.name?.trim().toLowerCase() === needle),
      );
    }
    return items;
  }, [scopedItems, filters.statusBucket, filters.urgency, filters.staffName]);

  // Counts stay on the scoped list so statusBucket filter does not collapse the overview bar.
  const confirmationSummary = useMemo(
    () => computeTaskConfirmationSummary(scopedItems),
    [scopedItems],
  );

  const tableTotal =
    filters.otOnly ||
    showCmScopeToggle ||
    filters.statusBucket ||
    filters.urgency ||
    filters.staffName
      ? displayItems.length
      : (data?.total ?? 0);
  const {
    mutate: deleteTask,
    isPending: isDeleting,
    variables: deletingVariables,
  } = useDeleteMyTask();

  const handleDelete = (task: MyTask) => {
    deleteTask(task.id, {
      onSuccess: () => {
        if (editingTask?.id === task.id) setEditingTask(null);
        if (assigningTask?.id === task.id) setAssigningTask(null);
        if (statusTask?.id === task.id) setStatusTask(null);
        if (evaluatingTask?.id === task.id) setEvaluatingTask(null);
      },
    });
  };

  const handleExport = () => {
    if (displayItems.length === 0) {
      message.warning('No tasks to export.');
      return;
    }

    setExporting(true);
    try {
      exportMyTasksToCsv(displayItems, columnDefs);
      message.success('Export downloaded.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={styles.root}>
      <div className={styles.controlBar}>
        <MyTaskFilters
          taskCategory={taskCategory}
          filters={filters}
          onChange={handleFiltersChange}
          onReset={handleReset}
          onExport={handleExport}
          exporting={exporting}
          taskCount={isLoading ? undefined : tableTotal}
        />
      </div>

      {filters.workDate ? (
        <p className={styles.outputSummary}>
          <strong>
            {filters.workDate === todayWorkDate() ? 'Today' : 'Work date'} ·{' '}
            {dayjs(filters.workDate, 'YYYY-MM-DD').format(DATE_FORMAT)}
          </strong>
          <span> · tasks whose date → deadline range includes this day</span>
        </p>
      ) : null}

      {filters.outputMetric && data ? (
        <p className={styles.outputSummary}>
          <strong>
            {formatNumber.format(displayItems.reduce((total, task) => total + task.quantity, 0))}{' '}
            {filters.outputMetric === 'project_slides' ? 'slides' : 'DA'}
          </strong>
          <span>
            {' '}
            from{' '}
            {filters.otOnly || filters.statusBucket || filters.urgency
              ? displayItems.length
              : data.total}{' '}
            tasks · {filters.outputMonth ?? ''}
          </span>
        </p>
      ) : null}

      {isError ? (
        <Alert
          type="error"
          showIcon
          message="Failed to load tasks"
          description={error instanceof Error ? error.message : 'Please try again.'}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      <div className={classNames(styles.board, cardClassName)}>
        {showCmScopeToggle && cmScopeCounts ? (
          <div className={styles.cmScopeBlock}>
            <Segmented
              className={classNames(controlStyles.segmented, styles.cmScopeToggle)}
              value={cmScope}
              onChange={(value) => handleCmScopeChange(value as CmProjectTaskScope)}
              options={[
                {
                  label: `${CM_PROJECT_TASK_SCOPE_LABELS.received} (${cmScopeCounts.received})`,
                  value: 'received',
                },
                {
                  label: `${CM_PROJECT_TASK_SCOPE_LABELS.staff} (${cmScopeCounts.staff})`,
                  value: 'staff',
                },
              ]}
            />
            <p className={styles.cmScopeHint}>{CM_PROJECT_TASK_SCOPE_HINTS[cmScope]}</p>
          </div>
        ) : null}

        <TaskConfirmationSummaryBar
          summary={confirmationSummary}
          activeBucket={filters.statusBucket}
          onBucketChange={(statusBucket) =>
            handleFiltersChange({ ...filters, statusBucket, confirmation: undefined })
          }
        />

        <div className={styles.tableRegion}>
          <MyTaskTable
            tasks={displayItems}
            loading={isLoading}
            total={tableTotal}
            onEdit={setEditingTask}
            canEditTask={canEditRow}
            onAssign={setAssigningTask}
            onUpdateStatus={setStatusTask}
            onEvaluate={setEvaluatingTask}
            onDelete={canDelete ? handleDelete : undefined}
            canAssign={canAssign}
            canEvaluate={canEvaluate}
            deletingTaskId={isDeleting ? (deletingVariables ?? null) : null}
            evaluationScope={showCmScopeToggle ? cmScope : undefined}
          />
        </div>
      </div>

      <AssignTaskModal
        open={assigningTask !== null}
        task={assigningTask}
        onClose={() => setAssigningTask(null)}
      />

      {role === ROLES.HEAD ? (
        <EditHeadTaskModal
          open={editingTask !== null}
          task={editingTask}
          onClose={() => setEditingTask(null)}
        />
      ) : null}
      {role !== ROLES.HEAD && editingUsesCreativeDrawer ? (
        <CreativeEditDrawer
          open={editingTask !== null}
          task={editingTask}
          onClose={() => setEditingTask(null)}
        />
      ) : null}
      {role !== ROLES.HEAD && !editingUsesCreativeDrawer ? (
        <EditTaskModal
          open={editingTask !== null}
          task={editingTask}
          role={role ?? ROLES.EMPLOYEE}
          canEvaluate={Boolean(
            canEvaluate && editingTask && canEvaluateTaskLayer(role, editingTask),
          )}
          onClose={() => setEditingTask(null)}
        />
      ) : null}

      <UpdateTaskStatusModal
        open={statusTask !== null}
        task={statusTask}
        onClose={() => setStatusTask(null)}
      />

      <EvaluateTaskModal
        open={evaluatingTask !== null}
        task={evaluatingTask}
        onClose={() => setEvaluatingTask(null)}
      />
    </div>
  );
}
