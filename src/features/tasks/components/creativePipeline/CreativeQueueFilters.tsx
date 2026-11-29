import { DatePicker, Input, Select } from 'antd';
import { DownOutlined, FilterOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { ReactNode } from 'react';
import { DATE_FORMAT } from '@/config/constants';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import {
  CREATIVE_ASSIGN_SHAPE_OPTIONS,
  CREATIVE_EVALUATION_OPTIONS_HANDOFF,
  CREATIVE_EVALUATION_OPTIONS_STAFF,
  type CreativeAssignShapeFilter,
  type CreativeEvaluationFilter,
  type CreativeQueueFilterVisibility,
  type CreativeQueueListFilters,
} from '../../utils/creativeQueueFilters';
import {
  TASK_SUMMARY_BUCKET_OPTIONS,
  type TaskSummaryBucket,
} from '../../utils/taskConfirmationSummary';
import styles from '../MyTaskFilters/MyTaskFilters.module.scss';

interface CreativeQueueFiltersProps {
  filters: CreativeQueueListFilters;
  visibility: CreativeQueueFilterVisibility;
  projectOptions: string[];
  onChange: (filters: CreativeQueueListFilters) => void;
  onReset: () => void;
  /** Figma control bar: CH/CM Segmented sits after search. */
  afterSearch?: ReactNode;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

export function CreativeQueueFilters({
  filters,
  visibility,
  projectOptions,
  onChange,
  onReset,
  afterSearch,
}: CreativeQueueFiltersProps) {
  const evaluationOptions =
    visibility.evaluationLayer === 'handoff'
      ? CREATIVE_EVALUATION_OPTIONS_HANDOFF
      : CREATIVE_EVALUATION_OPTIONS_STAFF;
  const assignShapeOptions = CREATIVE_ASSIGN_SHAPE_OPTIONS.filter((option) =>
    visibility.assignShapeOptions.includes(option.value),
  );

  return (
    <div className={styles.wrapper}>
      <FilterSection
        onReset={onReset}
        resetLabel="Bộ lọc"
        resetIcon={<FilterOutlined />}
        className={styles.filterSection}
        resetClassName={styles.filterButton}
      >
        <div className={styles.field}>
          <label className={styles.label} htmlFor="creative-queue-search">
            Tìm kiếm
          </label>
          <Input
            id="creative-queue-search"
            allowClear
            value={filters.search ?? ''}
            placeholder="Tìm kiếm..."
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
            className={styles.search}
          />
        </div>

        {afterSearch}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="creative-queue-project">
            Dự án
          </label>
          <Select
            id="creative-queue-project"
            placeholder="Dự án"
            allowClear
            value={filters.projectName}
            onChange={(value) => onChange({ ...filters, projectName: value })}
            options={projectOptions.map((name) => ({ value: name, label: name }))}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        {visibility.showAssignShape ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="creative-queue-assign-shape">
              Hình thức giao
            </label>
            <Select
              id="creative-queue-assign-shape"
              value={filters.assignShape ?? 'all'}
              onChange={(value: CreativeAssignShapeFilter) => {
                const next: CreativeQueueListFilters = {
                  ...filters,
                  assignShape: value,
                };
                if (value !== 'split' && value !== 'split_child') {
                  next.splitFrom = undefined;
                  next.splitTo = undefined;
                }
                onChange(next);
              }}
              options={assignShapeOptions}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
        ) : null}

        {visibility.showSplitDate ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="creative-queue-split-range">
              Thời gian chia
            </label>
            <DatePicker.RangePicker
              id="creative-queue-split-range"
              allowClear
              format={DATE_FORMAT}
              value={
                filters.splitFrom || filters.splitTo
                  ? [
                      filters.splitFrom ? dayjs(filters.splitFrom, 'YYYY-MM-DD') : null,
                      filters.splitTo ? dayjs(filters.splitTo, 'YYYY-MM-DD') : null,
                    ]
                  : null
              }
              onChange={(values) =>
                onChange({
                  ...filters,
                  splitFrom: values?.[0]?.format('YYYY-MM-DD'),
                  splitTo: values?.[1]?.format('YYYY-MM-DD'),
                })
              }
              className={styles.datePicker}
              style={{ width: 260 }}
            />
          </div>
        ) : null}

        {visibility.showEvaluation ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="creative-queue-evaluation">
              Đánh giá
            </label>
            <Select
              id="creative-queue-evaluation"
              value={filters.evaluation ?? 'all'}
              onChange={(value: CreativeEvaluationFilter) =>
                onChange({ ...filters, evaluation: value })
              }
              options={evaluationOptions}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
        ) : null}

        {visibility.showConfirmation ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="creative-queue-status-bucket">
              Trạng thái
            </label>
            <Select
              id="creative-queue-status-bucket"
              placeholder="Trạng thái"
              allowClear
              value={filters.statusBucket}
              onChange={(value: TaskSummaryBucket | undefined) =>
                onChange({ ...filters, statusBucket: value })
              }
              options={[...TASK_SUMMARY_BUCKET_OPTIONS]}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
        ) : null}
      </FilterSection>
    </div>
  );
}
