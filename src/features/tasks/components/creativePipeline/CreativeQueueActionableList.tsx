import {
  EditOutlined,
  FileImageOutlined,
  HighlightOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { Button } from 'antd';
import classNames from 'classnames';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { ProjectUrgencyBadge } from '@/features/projects/components/ProjectUrgencyBadge/ProjectUrgencyBadge';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import type { MyTask } from '../../schemas/task.schema';
import { getTaskDeadline } from '../../utils/taskDetail';
import { isQaTaskName } from '../../utils/taskScoreName';
import { resolveTaskUrgencyDisplay } from '../../utils/taskUrgency';
import { needsChBrief } from '../../utils/creativePipeline';
import styles from './creativePipeline.module.scss';

dayjs.extend(utc);

interface CreativeQueueActionableListProps {
  title: string;
  tasks: MyTask[];
  actionLabel: (task: MyTask) => string;
  onAction: (task: MyTask) => void;
}

const formatMetaDeadline = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  return dayjs.utc(iso).format('DD/MM, HH:mm');
};

const formatLateLabel = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const days = dayjs().startOf('day').diff(dayjs.utc(iso).startOf('day'), 'day');
  if (days <= 0) return null;
  return `trễ ${days} ngày`;
};

const resolveDockIcon = (task: MyTask) => {
  const name = task.taskName?.trim() ?? '';
  if (isQaTaskName(name) || /\bDA\b/i.test(name) || /^DA\b/i.test(name)) {
    return { icon: <HighlightOutlined />, tone: styles.dockDa as string };
  }
  return { icon: <FileImageOutlined />, tone: styles.dockSlides as string };
};

const resolveActionIcon = (label: string) => {
  if (label.includes('brief') || label.includes('Brief') || label.includes('Sửa')) {
    return <EditOutlined />;
  }
  if (label.includes('Giao') || label.includes('Đưa')) {
    return <UserAddOutlined />;
  }
  return <EditOutlined />;
};

export function CreativeQueueActionableList({
  title,
  tasks,
  actionLabel,
  onAction,
}: CreativeQueueActionableListProps) {
  if (tasks.length === 0) return null;

  return (
    <section className={styles.needsCard} aria-label={title}>
      <header className={styles.needsHeader}>
        <h2 className={styles.needsTitle}>{title}</h2>
        <span className={styles.countBadge}>{tasks.length}</span>
      </header>
      <ul className={styles.needsList}>
        {tasks.map((task) => {
          const dock = resolveDockIcon(task);
          const deadline = getTaskDeadline(task);
          const late = formatLateLabel(deadline);
          const pmName = task.projectManager?.name?.trim();
          const label = actionLabel(task);
          const briefMissing = needsChBrief(task);
          const qty = task.quantity > 0 ? task.quantity : null;
          const titleLine = [task.taskCode, task.taskName, qty].filter(Boolean).join(' · ');

          return (
            <li key={task.id} className={styles.needsItem}>
              <div
                className={styles.needsRow}
                role="button"
                tabIndex={0}
                onClick={() => onAction(task)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onAction(task);
                  }
                }}
              >
                <span className={classNames(styles.dockIcon, dock.tone)} aria-hidden>
                  {dock.icon}
                </span>
                <span className={styles.needsBody}>
                  <span className={styles.needsTaskTitle}>{titleLine}</span>
                  <span className={styles.needsMeta}>
                    {task.projectName ? (
                      <span className={styles.needsMetaMuted}>{task.projectName}</span>
                    ) : null}
                    {pmName ? (
                      <span className={styles.needsPerson}>
                        <RoleInitialsAvatar name={pmName} role="pm" size={20} />
                        <span className={styles.needsPersonName}>{pmName}</span>
                        <span className={styles.needsPersonRole}>PM</span>
                      </span>
                    ) : null}
                    <span className={styles.needsMetaMuted}>
                      · hạn {formatMetaDeadline(deadline)}
                      {late ? (
                        <>
                          {' · '}
                          <span className={styles.needsLate}>{late}</span>
                        </>
                      ) : null}
                    </span>
                  </span>
                </span>
                <span className={styles.needsTrailing}>
                  <ProjectUrgencyBadge urgency={resolveTaskUrgencyDisplay(task)} compact />
                  <span
                    className={classNames(
                      styles.briefBadge,
                      briefMissing ? styles.briefMissing : styles.briefReady,
                    )}
                  >
                    {briefMissing ? 'Thiếu brief' : 'Brief đủ'}
                  </span>
                  <Button
                    className={styles.needsActionBtn}
                    icon={resolveActionIcon(label)}
                    onClick={(event) => {
                      event.stopPropagation();
                      onAction(task);
                    }}
                  >
                    {label}
                  </Button>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
