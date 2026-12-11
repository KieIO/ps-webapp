import { useCallback } from 'react';
import { Alert, Badge, Button, Result, Tabs } from 'antd';
import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { buildMyTaskDetailPath, DATE_FORMAT, ROUTES } from '@/config/constants';
import { isApiForbiddenError } from '@/shared/api/apiError';
import { GlobalLoadingSpinner } from '@/shared/ui/GlobalLoadingSpinner/GlobalLoadingSpinner';
import { useOvertimeDetail } from '@/features/overtime/hooks/useOvertime';
import { TaskDetailHistoryPanel } from '../TaskDetailHistoryPanel/TaskDetailHistoryPanel';
import { TaskDetailSplitChildren } from '../TaskDetailSplitChildren/TaskDetailSplitChildren';
import { TaskDetailSummaryCard } from '../TaskDetailSummaryCard/TaskDetailSummaryCard';
import { TaskRevisionHistoryTab } from '../TaskRevisionHistoryTab/TaskRevisionHistoryTab';
import { useMyTask } from '../../hooks/useMyTask';
import { formatHasRevisionChildrenLabel, hasRevisionChildren } from '../../utils/taskRevision';
import { isSplitParentTask } from '../../utils/creativePipeline';
import {
  EVALUATION_LAYER_TITLES,
  hasChEvaluation,
  isCreativePastChToCmHandoff,
} from '../../utils/taskEvaluation';
import { formatEvaluationQuantitySummary, hasCmEvaluation } from '../../utils/evaluationRemainder';
import { formatCompletionPercentDisplay } from '../../utils/evaluationCompletion';
import styles from './TaskDetailView.module.scss';

interface TaskDetailViewProps {
  taskId: string;
}

type DetailTabKey = 'details' | 'revision' | 'evaluation';

const isDetailTabKey = (value: string | null): value is DetailTabKey =>
  value === 'details' || value === 'revision' || value === 'evaluation';

function EvaluationScoreGrid({
  title,
  percent,
  score,
  note,
  quantitySummary,
}: {
  title: string;
  percent?: number | null;
  score?: string | null;
  note?: string | null;
  quantitySummary?: string | null;
}) {
  const recorded =
    percent != null ||
    Boolean(score?.trim()) ||
    Boolean(note?.trim()) ||
    Boolean(quantitySummary?.trim());
  return (
    <section>
      <p className={styles.sectionTitle}>{title}</p>
      {recorded ? (
        <div className={styles.evalGrid}>
          {quantitySummary ? (
            <div className={styles.evalItem}>
              <span className={styles.evalLabel}>Accepted quantity</span>
              <span className={styles.evalValue}>{quantitySummary}</span>
            </div>
          ) : null}
          <div className={styles.evalItem}>
            <span className={styles.evalLabel}>Completion</span>
            <span className={styles.evalValue}>{formatCompletionPercentDisplay(percent)}</span>
          </div>
          <div className={styles.evalItem}>
            <span className={styles.evalLabel}>Evaluation</span>
            <span className={styles.evalValue}>{score?.trim() || '—'}</span>
          </div>
          <div className={styles.evalItem}>
            <span className={styles.evalLabel}>Note</span>
            <span className={styles.evalValue}>{note?.trim() || '—'}</span>
          </div>
        </div>
      ) : (
        <div className={styles.emptyBlock}>No evaluation yet</div>
      )}
    </section>
  );
}

const resolveFromTaskId = (raw: string | null, currentTaskId: string): string | null => {
  const from = raw?.trim();
  if (!from || from === currentTaskId) return null;
  return from;
};

export function TaskDetailView({ taskId }: TaskDetailViewProps) {
  const navigate = useNavigate();
  const { data: task, isLoading, isError, error } = useMyTask(taskId);
  const otQuery = useOvertimeDetail(
    task?.overtimeRequestId ?? null,
    Boolean(task?.overtimeRequestId),
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab');
  const fromTaskId = resolveFromTaskId(searchParams.get('from'), taskId);
  const activeTab: DetailTabKey = isDetailTabKey(tabFromUrl) ? tabFromUrl : 'details';

  const openRevisionTab = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', 'revision');
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const openEvaluationTab = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', 'evaluation');
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const handleTabChange = (key: string) => {
    const nextTab = isDetailTabKey(key) ? key : 'details';
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextTab === 'details') {
          next.delete('tab');
        } else {
          next.set('tab', nextTab);
        }
        return next;
      },
      { replace: true },
    );
  };

  if (isLoading) {
    return <GlobalLoadingSpinner />;
  }

  if (isError || !task) {
    const forbidden = isApiForbiddenError(error);
    return (
      <Result
        status={forbidden ? 403 : 'error'}
        title={forbidden ? 'No access to this task' : 'Could not load task'}
        subTitle={
          forbidden
            ? 'You do not have access to this task. Split parents are limited to CM / managers.'
            : 'The task may have been deleted, or you may not have access.'
        }
        extra={
          fromTaskId ? (
            <Button type="primary" onClick={() => navigate(buildMyTaskDetailPath(fromTaskId))}>
              Back to task detail
            </Button>
          ) : (
            <Button type="primary" onClick={() => navigate(ROUTES.PROJECT_TASKS)}>
              Back to Project Tasks
            </Button>
          )
        }
      />
    );
  }

  const ot = otQuery.data;
  const revisionCount = task.revisionChildCount ?? 0;
  const showParentRevisionCue = hasRevisionChildren(task);

  return (
    <>
      <div className={styles.summary}>
        <TaskDetailSummaryCard
          task={task}
          onOpenRevisionTab={openRevisionTab}
          onOpenEvaluationTab={openEvaluationTab}
        />
      </div>

      {task.overtimeRequestId ? (
        <Alert
          className={styles.otBanner}
          type="warning"
          showIcon
          message="Linked to an OT request"
          description={
            ot
              ? `OT date ${dayjs(ot.otDate).format(DATE_FORMAT)} · ${ot.startTime}–${ot.endTime} · estimated ${ot.estimatedHours}h${
                  ot.actualHours != null ? ` · actual ${ot.actualHours}h` : ''
                }`
              : task.description || 'Created from an OT assign-task flow.'
          }
        />
      ) : null}

      <div className={styles.body}>
        <div className={styles.main}>
          <TaskDetailSplitChildren task={task} />
          <div className={styles.tabsCard}>
            <Tabs
              activeKey={activeTab}
              onChange={handleTabChange}
              items={[
                {
                  key: 'details',
                  label: 'Details & description',
                  children: (
                    <div className={styles.detailStack}>
                      <section>
                        <p className={styles.sectionTitle}>Description</p>
                        <p
                          className={
                            task.description.trim() ? styles.description : styles.emptyText
                          }
                        >
                          {task.description.trim() || 'Not set'}
                        </p>
                      </section>

                      {task.additionalFactors.trim() ? (
                        <section>
                          <p className={styles.sectionTitle}>Additional factors</p>
                          <p className={styles.description}>{task.additionalFactors}</p>
                        </section>
                      ) : null}

                      <section>
                        <p className={styles.sectionTitle}>Note</p>
                        <p
                          className={task.staffNote.trim() ? styles.description : styles.emptyText}
                        >
                          {task.staffNote.trim() || 'Not set'}
                        </p>
                      </section>

                      <section>
                        <p className={styles.sectionTitle}>Attachments</p>
                        <p className={styles.emptyText}>No attachments yet</p>
                      </section>
                    </div>
                  ),
                },
                {
                  key: 'revision',
                  label: showParentRevisionCue ? (
                    <span className={styles.tabLabelWithBadge}>
                      Revision
                      <Badge
                        count={revisionCount}
                        overflowCount={99}
                        color="cyan"
                        title={formatHasRevisionChildrenLabel(revisionCount)}
                      />
                    </span>
                  ) : (
                    'Revision'
                  ),
                  children: <TaskRevisionHistoryTab task={task} />,
                },
                {
                  key: 'evaluation',
                  label: 'Evaluation',
                  children: (() => {
                    const quantitySummary = formatEvaluationQuantitySummary(task);
                    const chScoreGrid = (
                      <EvaluationScoreGrid
                        title={EVALUATION_LAYER_TITLES.ch}
                        percent={task.chCompletionPercent}
                        score={task.chEvaluation}
                        note={task.chNote}
                      />
                    );
                    if (isSplitParentTask(task)) {
                      return (
                        <div className={styles.detailStack}>
                          {chScoreGrid}
                          <EvaluationScoreGrid
                            title={EVALUATION_LAYER_TITLES.handoff}
                            percent={task.handoffCompletionPercent}
                            score={task.handoffEvaluation}
                            note={task.handoffNote}
                          />
                        </div>
                      );
                    }
                    if (isCreativePastChToCmHandoff(task) && hasChEvaluation(task)) {
                      if (hasCmEvaluation(task)) {
                        return (
                          <div className={styles.detailStack}>
                            {chScoreGrid}
                            <EvaluationScoreGrid
                              title={EVALUATION_LAYER_TITLES.staff}
                              percent={task.completionPercent}
                              score={task.pmEvaluation}
                              note={task.pmNote}
                              quantitySummary={quantitySummary}
                            />
                          </div>
                        );
                      }
                      return <div className={styles.detailStack}>{chScoreGrid}</div>;
                    }
                    if (hasCmEvaluation(task)) {
                      return (
                        <div className={styles.evalGrid}>
                          {quantitySummary ? (
                            <div className={styles.evalItem}>
                              <span className={styles.evalLabel}>Accepted quantity</span>
                              <span className={styles.evalValue}>{quantitySummary}</span>
                            </div>
                          ) : null}
                          <div className={styles.evalItem}>
                            <span className={styles.evalLabel}>Completion</span>
                            <span className={styles.evalValue}>
                              {formatCompletionPercentDisplay(task.completionPercent)}
                            </span>
                          </div>
                          <div className={styles.evalItem}>
                            <span className={styles.evalLabel}>Evaluation</span>
                            <span className={styles.evalValue}>{task.pmEvaluation || '—'}</span>
                          </div>
                          <div className={styles.evalItem}>
                            <span className={styles.evalLabel}>Note</span>
                            <span className={styles.evalValue}>{task.pmNote || '—'}</span>
                          </div>
                        </div>
                      );
                    }
                    return <div className={styles.emptyBlock}>No evaluation yet</div>;
                  })(),
                },
              ]}
            />
          </div>
        </div>

        <div className={styles.side}>
          <TaskDetailHistoryPanel task={task} />
        </div>
      </div>
    </>
  );
}
