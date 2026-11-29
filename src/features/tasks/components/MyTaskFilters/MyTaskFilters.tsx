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
            Tìm kiếm
          </label>
          <Input
            id="my-task-search"
            allowClear
            value={filters.search ?? ''}
            placeholder="Tìm task, dự án, nhân sự..."
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
            className={styles.search}
          />
        </div>

        {isProject ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-work-date-filter">
              Ngày làm việc
            </label>
            <div className={styles.workDateControls}>
              <Tooltip title="Task có khoảng date → deadline trùng hôm nay">
                <Button
                  type={isTodaySelected ? 'primary' : 'default'}
                  className={styles.todayButton}
                  onClick={() => onChange({ ...filters, workDate: today })}
                >
                  Hôm nay
                </Button>
              </Tooltip>
              <DatePicker
                id="my-task-work-date-filter"
                picker="date"
                allowClear
                inputReadOnly
                format={DATE_FORMAT}
                placeholder="Tất cả ngày"
                presets={[{ label: 'Hôm nay', value: dayjs() }]}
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
            Trạng thái
          </label>
          <Select
            id="my-task-status-bucket-filter"
            placeholder="Trạng thái"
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
            Dự án
          </label>
          <Select
            id="my-task-project-filter"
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

        {isProject ? (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-urgency-filter">
              Ưu tiên
            </label>
            <Select
              id="my-task-urgency-filter"
              placeholder="Ưu tiên"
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
            Bộ lọc
            {advancedOpen ? (
              <UpOutlined className={styles.chevron} />
            ) : (
              <DownOutlined className={styles.chevron} />
            )}
          </Button>
        ) : (
          <Button icon={<FilterOutlined />} onClick={onReset} className={styles.filterButton}>
            Bộ lọc
          </Button>
        )}
      </FilterSection>

      <div className={styles.toolbarMeta}>
        {taskCount != null ? <span className={styles.taskCount}>{taskCount} task</span> : null}
        <Button
          icon={<DownloadOutlined />}
          onClick={onExport}
          loading={exporting}
          className={styles.export}
        >
          Xuất Excel
        </Button>
      </div>

      {isProject && advancedOpen ? (
        <div className={styles.advancedRow}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-staff-filter">
              Nhân sự
            </label>
            <Select
              id="my-task-staff-filter"
              placeholder="Nhân sự"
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
              Kết quả hoàn thành
            </label>
            <Select
              id="my-task-timeliness-filter"
              placeholder="Kết quả hoàn thành"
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
                { value: 'completed', label: 'Tất cả đã hoàn thành' },
                { value: 'on_time', label: 'Đúng hạn' },
                { value: 'not_on_time', label: 'Không đúng hạn' },
              ]}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="my-task-completed-month-filter">
              Hoàn thành trong tháng
            </label>
            <DatePicker
              id="my-task-completed-month-filter"
              picker="month"
              format={(value) => `Tháng ${value.format('M/YYYY')}`}
              allowClear
              inputReadOnly
              placeholder="Tháng hoàn thành"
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
              Loại output
            </label>
            <Select
              id="my-task-output-filter"
              placeholder="Loại output"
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
              Ngày task trong tháng
            </label>
            <DatePicker
              id="my-task-output-month-filter"
              picker="month"
              format={(value) => `Tháng ${value.format('M/YYYY')}`}
              allowClear
              inputReadOnly
              placeholder="Tháng task"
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
              options={[{ value: 'ot', label: 'Chỉ task OT' }]}
              suffixIcon={selectSuffix}
              className={styles.select}
              popupMatchSelectWidth={false}
            />
          </div>
          <Button onClick={onReset} className={styles.filterButton}>
            Xóa bộ lọc
          </Button>
        </div>
      ) : null}
    </div>
  );
}
