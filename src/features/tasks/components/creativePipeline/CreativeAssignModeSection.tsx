import { Alert } from 'antd';
import { Link } from 'react-router-dom';
import { buildMyTaskDetailPath } from '@/config/constants';
import type { MyTask } from '../../schemas/task.schema';
import {
  getCreativeSplitSubtasks,
  isSplitQuantityConserved,
  resolveCreativeAssignMode,
  resolveWholeAssignStaff,
  sumSplitChildrenQuantity,
} from '../../utils/creativePipeline';
import styles from './creativePipeline.module.scss';

interface CreativeAssignModeSectionProps {
  task: MyTask;
  allTasks: MyTask[];
}

export function CreativeAssignModeSection({ task, allTasks }: CreativeAssignModeSectionProps) {
  const assignMode = resolveCreativeAssignMode(task);
  const subtasks = assignMode === 'split' ? getCreativeSplitSubtasks(task, allTasks) : [];
  const childStaff = resolveWholeAssignStaff(task);
  const allocated = sumSplitChildrenQuantity(subtasks);
  const conserved = isSplitQuantityConserved(task.quantity, subtasks);

  if (assignMode == null) {
    return (
      <Alert
        type="info"
        showIcon
        className={styles.banner}
        message="Staff unassigned"
        description="Use Assign to Staff on the queue to split into at least one part."
      />
    );
  }

  return (
    <>
      <p className={styles.sectionLabel}>Split</p>
      {!conserved && subtasks.length > 0 ? (
        <Alert
          type="warning"
          showIcon
          className={styles.banner}
          message="Part SL total does not match parent SL"
          description={`Allocated ${allocated} / total ${task.quantity}. Adjust each subtask SL to match.`}
        />
      ) : null}
      {subtasks.length > 0 ? (
        subtasks.map((subtask, index) => (
          <div className={styles.subtaskCard} key={subtask.id}>
            <div className={styles.subtaskHeader}>
              <span>
                Subtask {index + 1}: {subtask.taskName}
              </span>
              <Link to={buildMyTaskDetailPath(subtask.id)}>Open</Link>
            </div>
            <p className={styles.contextMeta}>
              {subtask.taskCode}
              {subtask.staff[0]?.name ? ` · ${subtask.staff[0].name}` : ''}
              {subtask.quantity != null ? ` · SL: ${subtask.quantity}` : ''}
            </p>
          </div>
        ))
      ) : (
        <Alert
          type="warning"
          showIcon
          className={styles.banner}
          message="Could not load subtasks"
          description={`Assigned Staff: ${childStaff.map((member) => member.name).join(', ') || '—'}. Open child tasks in My Tasks (code ${task.taskCode}-S…).`}
        />
      )}
    </>
  );
}
