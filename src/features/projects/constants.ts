import {
  EVALUATION_LEVELS,
  PROJECT_DEPARTMENTS,
  PROJECT_STATUSES,
  PROJECT_URGENCY_COLORS,
  type EvaluationLevel,
  type ProjectDepartment,
  type ProjectStatus,
  type ProjectUrgencyColor,
} from './schemas/project.schema';
import { URGENCY_AUTO_STYLE, URGENCY_STYLES } from '@/shared/constants/urgencyStyles';
import type { StatusPillVariant } from '@/shared/ui/StatusPill/StatusPill';

export const PROJECT_NAME_COLUMN_LABEL = 'Tên dự án';

/** Single source of truth — used on /projects summary bar, table badge, filters, export. */
export const STATUS_LABELS: Record<ProjectStatus, string> = {
  not_updated: 'Chưa cập nhật',
  in_progress: 'Đang làm',
  finish: 'Hoàn thành',
  cancel: 'Hủy',
};

export const STATUS_VARIANT: Record<ProjectStatus, StatusPillVariant> = {
  not_updated: 'pending',
  in_progress: 'in-progress',
  finish: 'completed',
  cancel: 'on-leave',
};

export const DEPARTMENT_LABELS: Record<ProjectDepartment, string> = {
  project: 'Project',
  creative: 'Creative',
  admin: 'Admin / HR',
};

export const DEPARTMENT_OPTIONS = PROJECT_DEPARTMENTS.map((value) => ({
  value,
  label: DEPARTMENT_LABELS[value],
}));

export const STATUS_OPTIONS = PROJECT_STATUSES.map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));

export const PROJECT_LEVEL_OPTIONS = EVALUATION_LEVELS.map((value) => ({
  value,
  label: `Level ${value}`,
}));

export const EVALUATION_LEVEL_OPTIONS = EVALUATION_LEVELS.map((value) => ({
  value,
  label: `Level ${value}`,
}));

export const EVALUATION_LEVEL_LABELS: Record<EvaluationLevel, string> = {
  1: 'Level 1',
  2: 'Level 2',
  3: 'Level 3',
  4: 'Level 4',
  5: 'Level 5',
};

/**
 * Đánh giá task / project score (1–5).
 * Same scale as volume / nature / time / projectLevel classification (1–5).
 */
export const EVALUATION_SCORE_OPTIONS = ['1', '2', '3', '4', '5'].map((value) => ({
  value,
  label: value,
}));

export const PROJECT_URGENCY_STYLES: Record<ProjectUrgencyColor, { dot: string; label: string }> = {
  red: { dot: URGENCY_STYLES.red.dot, label: URGENCY_STYLES.red.label },
  orange: { dot: URGENCY_STYLES.orange.dot, label: URGENCY_STYLES.orange.label },
  yellow: { dot: URGENCY_STYLES.yellow.dot, label: URGENCY_STYLES.yellow.label },
  cyan: { dot: URGENCY_STYLES.cyan.dot, label: URGENCY_STYLES.cyan.label },
  purple: { dot: URGENCY_STYLES.purple.dot, label: URGENCY_STYLES.purple.label },
  green: { dot: URGENCY_STYLES.green.dot, label: URGENCY_STYLES.green.label },
  gray: { dot: URGENCY_STYLES.gray.dot, label: URGENCY_STYLES.gray.label },
};

export const PROJECT_URGENCY_SETTING_STYLES = {
  auto: { dot: URGENCY_AUTO_STYLE.dot, label: URGENCY_AUTO_STYLE.label },
  ...PROJECT_URGENCY_STYLES,
} as const;

export const PROJECT_URGENCY_COLOR_ORDER = PROJECT_URGENCY_COLORS;

export const PROJECT_EVALUATION_COLUMN_HEADERS = {
  volume: 'Khối Lượng',
  nature: 'Tính Chất',
  time: 'Thời Gian',
  additionalFactors: 'Yếu Tố Bổ Sung',
} as const;

export const PROJECT_TABLE_COLUMN_HEADERS = {
  code: 'Project code',
  /** Figma list column: project name + client stacked. */
  project: 'Dự án',
  client: 'Khách hàng',
  department: 'Phòng ban',
  tasks: 'Tasks',
  /** Figma list column: start–end + duration. */
  schedule: 'Thời gian',
  startDate: 'Ngày bắt đầu',
  endDate: 'Ngày kết thúc',
  level: 'Level',
  headName: 'Trưởng phòng',
  brief: 'Brief',
  pmName: 'PM',
  members: 'Thành viên',
  slides: 'Slides',
  completion: 'Tiến độ',
  evaluation: 'Đánh giá',
  note: 'Ghi chú',
  /** Client Knowledge notes (Employee project list). */
  clientNotes: 'Client notes',
  status: 'Trạng thái',
  finishedDate: 'Ngày hoàn thành',
} as const;

/** Project detail summary blocks (Tasks / per-type qty / %). */
export const PROJECT_DETAIL_STAT_LABELS = {
  tasks: 'Tasks',
  completion: '% Hoàn thành',
} as const;

export const PROJECT_DETAIL_TYPE_QUANTITY_HINT =
  'Tổng qty theo loại task trên trang (không đếm trùng khi đã chia nhỏ; bỏ từ chối / hủy)';

export const PROJECT_FILTER_LABELS = {
  search: 'Tìm kiếm',
  searchPlaceholder: 'Tìm dự án, khách hàng...',
  client: 'Khách hàng',
  clientPlaceholder: 'Khách hàng',
  status: 'Trạng thái',
  statusPlaceholder: 'Trạng thái',
  headName: 'Trưởng phòng',
  headPlaceholder: 'Trưởng phòng',
  pm: 'PM',
  pmPlaceholder: 'PM',
  level: 'Level dự án',
  levelPlaceholder: 'Level',
  export: 'Xuất Excel',
} as const;

export const PROJECTS_PAGE_SIZE = 10;

export const PROJECTS_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export const PROJECT_TASKS_PAGE_SIZE = 10;

export const PROJECT_TASKS_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
