import { useState } from 'react';
import { Button, DatePicker, Input, Select, Tooltip } from 'antd';
import {
  CalendarOutlined,
  DownloadOutlined,
  DownOutlined,
  FilterOutlined,
  SearchOutlined,
  UpOutlined,
} from '@ant-design/icons';
import classNames from 'classnames';
import dayjs from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { TASK_URGENCY_OPTIONS } from '../../constants';
import { useMyTaskProjectOptions, useMyTaskStaffNameOptions } from '../../hooks/useMyTaskList';
import type { MyTaskListFilters, TaskCategory } from '../../schemas/task.schema';
import { TASK_SUMMARY_BUCKET_OPTIONS } from '../../utils/taskConfirmationSummary';
import { todayWorkDate } from '../../utils/taskWorkDate';
import styles from './MyTaskFilters.module.scss';

interface MyTaskFiltersProps {
  taskCategory: TaskCategory;
  filters: MyTaskListFilters;
  onChange: (filters: MyTaskListFilters) => void;
  onReset: () => void;
  onExport: () => void;
  exporting?: boolean;
  /** Visible task count for the Figma toolbar meta ("12 task"). */
  taskCount?: number;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

export function MyTaskFilters({
  taskCategory,
  filters,
  onChange,
  onReset,
  onExport,
  exporting,
  taskCount,
}: MyTaskFiltersProps) {
  const { data: projectOptions = [] } = useMyTaskProjectOptions(taskCategory);
  const { data: staffNameOptions = [] } = useMyTaskStaffNameOptions(taskCategory);
  const today = todayWorkDate();
  const isTodaySelected = filters.workDate === today;
  const isProject = taskCategory === 'project';
  const hasAdvancedActive = Boolean(
    filters.staffName ||
      filters.timeliness ||
      filters.completedMonth ||
      filters.outputMetric ||
      filters.outputMonth ||
      filters.otOnly,
  );
  const [advancedOpen, setAdvancedOpen] = useState(hasAdvancedActive);

  return (
    <div className={styles.wrapper}>
      <FilterSection className={styles.filterSection} resetClassName={styles.filterButton}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="my-task-search">
            Search
          </label>
          <Input
            id="my-task-search"
            allowClear
            value={filters.search ?? ''}
            placeholder="Search tasks, projects, staff…"
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
            className={styles.search}
          />
        </div>

        {isProject ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-work-date-filter">
              Work date
            </label>
            <div className={styles.workDateControls}>
              <Tooltip title="Tasks whose date → deadline range includes today">
                <Button
                  type={isTodaySelected ? 'primary' : 'default'}
                  className={styles.todayButton}
                  onClick={() => onChange({ ...filters, workDate: today })}
                >
                  Today
                </Button>
              </Tooltip>
              <DatePicker
                id="my-task-work-date-filter"
                picker="date"
                allowClear
                inputReadOnly
                format={DATE_FORMAT}
                placeholder="All dates"
                presets={[{ label: 'Today', value: dayjs() }]}
                value={filters.workDate ? dayjs(filters.workDate, 'YYYY-MM-DD') : null}
                onChange={(value) =>
                  onChange({
                    ...filters,
                    workDate: value?.format('YYYY-MM-DD'),
                  })
                }
                suffixIcon={<CalendarOutlined className={styles.chevron} aria-hidden />}
                className={styles.datePicker}
              />
            </div>
          </div>
        ) : null}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="my-task-status-bucket-filter">
            Status
          </label>
          <Select
            id="my-task-status-bucket-filter"
            placeholder="All statuses"
            allowClear
            value={filters.statusBucket}
            onChange={(value) =>
              onChange({ ...filters, statusBucket: value, confirmation: undefined })
            }
            options={[...TASK_SUMMARY_BUCKET_OPTIONS]}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="my-task-project-filter">
            Project
          </label>
          <Select
            id="my-task-project-filter"
            placeholder="All projects"
            allowClear
            value={filters.projectName}
            onChange={(value) => onChange({ ...filters, projectName: value })}
            options={projectOptions.map((name) => ({ value: name, label: name }))}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        {isProject ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-urgency-filter">
              Priority
            </label>
            <Select
              id="my-task-urgency-filter"
              placeholder="All priorities"
              allowClear
              value={filters.urgency}
              onChange={(value) => onChange({ ...filters, urgency: value })}
              options={TASK_URGENCY_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
        ) : null}

        {isProject ? (
          <Button
            icon={<FilterOutlined />}
            className={classNames(styles.filterButton, advancedOpen && styles.filterButtonActive)}
            onClick={() => setAdvancedOpen((open) => !open)}
            aria-expanded={advancedOpen}
          >
            Filters
            {advancedOpen ? (
              <UpOutlined className={styles.chevron} />
            ) : (
              <DownOutlined className={styles.chevron} />
            )}
          </Button>
        ) : (
          <Button icon={<FilterOutlined />} onClick={onReset} className={styles.filterButton}>
            Filters
          </Button>
        )}
      </FilterSection>

      <div className={styles.toolbarMeta}>
        {taskCount != null ? <span className={styles.taskCount}>{taskCount} tasks</span> : null}
        <Button
          icon={<DownloadOutlined />}
          onClick={onExport}
          loading={exporting}
          className={styles.export}
        >
          Export Excel
        </Button>
      </div>

      {isProject && advancedOpen ? (
        <div className={styles.advancedRow}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-staff-filter">
              Staff
            </label>
            <Select
              id="my-task-staff-filter"
              placeholder="All staff"
              allowClear
              showSearch
              optionFilterProp="label"
              value={filters.staffName}
              onChange={(value) => onChange({ ...filters, staffName: value })}
              options={staffNameOptions.map((name) => ({ value: name, label: name }))}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-timeliness-filter">
              Completion result
            </label>
            <Select
              id="my-task-timeliness-filter"
              placeholder="Completion result"
              allowClear
              value={filters.timeliness}
              onChange={(value) => {
                onChange({
                  ...filters,
                  timeliness: value,
                  completedMonth: value
                    ? (filters.completedMonth ?? dayjs().format('YYYY-MM'))
                    : undefined,
                });
              }}
              options={[
                { value: 'completed', label: 'All completed' },
                { value: 'on_time', label: 'On time' },
                { value: 'not_on_time', label: 'Not on time' },
              ]}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-completed-month-filter">
              Completed in month
            </label>
            <DatePicker
              id="my-task-completed-month-filter"
              picker="month"
              format={(value) => value.format('MMM YYYY')}
              allowClear
              inputReadOnly
              placeholder="Completion month"
              value={filters.completedMonth ? dayjs(filters.completedMonth, 'YYYY-MM') : null}
              onChange={(value) =>
                onChange({
                  ...filters,
                  timeliness: value ? (filters.timeliness ?? 'completed') : undefined,
                  completedMonth: value?.format('YYYY-MM'),
                })
              }
              suffixIcon={<CalendarOutlined className={styles.chevron} aria-hidden />}
              className={`${styles.datePicker} ${styles.datePickerWide}`}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-output-filter">
              Output type
            </label>
            <Select
              id="my-task-output-filter"
              placeholder="Output type"
              allowClear
              value={filters.outputMetric}
              onChange={(value) =>
                onChange({
                  ...filters,
                  outputMetric: value,
                  outputMonth: value
                    ? (filters.outputMonth ?? dayjs().format('YYYY-MM'))
                    : undefined,
                })
              }
              options={[
                { value: 'project_slides', label: 'Slides · Project' },
                { value: 'creative_da', label: 'DA · Creative' },
              ]}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-output-month-filter">
              Task date in month
            </label>
            <DatePicker
              id="my-task-output-month-filter"
              picker="month"
              format={(value) => value.format('MMM YYYY')}
              allowClear
              inputReadOnly
              placeholder="Task month"
              value={filters.outputMonth ? dayjs(filters.outputMonth, 'YYYY-MM') : null}
              onChange={(value) =>
                onChange({
                  ...filters,
                  outputMetric: value ? (filters.outputMetric ?? 'project_slides') : undefined,
                  outputMonth: value?.format('YYYY-MM'),
                })
              }
              suffixIcon={<CalendarOutlined className={styles.chevron} aria-hidden />}
              className={`${styles.datePicker} ${styles.datePickerWide}`}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-ot-filter">
              Overtime
            </label>
            <Select
              id="my-task-ot-filter"
              placeholder="Overtime"
              allowClear
              value={filters.otOnly ? 'ot' : undefined}
              onChange={(value) =>
                onChange({ ...filters, otOnly: value === 'ot' ? true : undefined })
              }
              options={[{ value: 'ot', label: 'OT tasks only' }]}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
          <Button onClick={onReset} className={styles.filterButton}>
            Clear filters
          </Button>
        </div>
      ) : null}
    </div>
  );
}
