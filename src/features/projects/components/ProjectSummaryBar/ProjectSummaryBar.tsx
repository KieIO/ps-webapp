import {
  STATUS_SUMMARY_TOTAL_KEY,
  StatusSummaryBar,
  type StatusSummaryItem,
} from '@/shared/ui/StatusSummaryBar/StatusSummaryBar';
import { STATUS_LABELS } from '../../constants';
import type { ProjectStatus } from '../../schemas/project.schema';
import type { ProjectStatusSummary } from '../../utils/projectSummary';

interface ProjectSummaryBarProps {
  summary: ProjectStatusSummary;
  activeStatus?: ProjectStatus;
  onStatusChange?: (status: ProjectStatus | undefined) => void;
}

const PILL_TO_STATUS: Record<string, ProjectStatus> = {
  notUpdated: 'not_updated',
  inProgress: 'in_progress',
  finish: 'finish',
  cancel: 'cancel',
};

const STATUS_TO_PILL: Record<ProjectStatus, string> = {
  not_updated: 'notUpdated',
  in_progress: 'inProgress',
  finish: 'finish',
  cancel: 'cancel',
};

export function ProjectSummaryBar({
  summary,
  activeStatus,
  onStatusChange,
}: ProjectSummaryBarProps) {
  const items: StatusSummaryItem[] = [
    { key: STATUS_SUMMARY_TOTAL_KEY, label: `Total: ${summary.total}`, tone: 'neutral' },
    {
      key: 'notUpdated',
      label: `${STATUS_LABELS.not_updated}: ${summary.notUpdated}`,
      tone: 'pending',
    },
    {
      key: 'inProgress',
      label: `${STATUS_LABELS.in_progress}: ${summary.inProgress}`,
      tone: 'progress',
    },
    {
      key: 'finish',
      label: `${STATUS_LABELS.finish}: ${summary.finish}`,
      tone: 'success',
    },
    {
      key: 'cancel',
      label: `${STATUS_LABELS.cancel}: ${summary.cancel}`,
      tone: 'muted',
    },
  ];

  return (
    <StatusSummaryBar
      items={items}
      aria-label="Project status summary"
      activeKey={activeStatus ? STATUS_TO_PILL[activeStatus] : null}
      onSelect={
        onStatusChange ? (key) => onStatusChange(key ? PILL_TO_STATUS[key] : undefined) : undefined
      }
    />
  );
}
