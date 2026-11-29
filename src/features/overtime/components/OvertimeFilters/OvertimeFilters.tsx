import { Button, DatePicker, Input, Select } from 'antd';
import {
  CalendarOutlined,
  DownOutlined,
  DownloadOutlined,
  FilterOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { DATE_FORMAT } from '@/config/constants';
import { OT_FILTER_LABELS, OT_STATUS_OPTIONS } from '../../constants';
import type { OvertimeListFilters } from '../../schemas/overtime.schema';
import styles from './OvertimeFilters.module.scss';

interface SelectOption {
  value: string;
  label: string;
}

interface OvertimeFiltersProps {
  filters: OvertimeListFilters;
  onChange: (filters: OvertimeListFilters) => void;
  onReset: () => void;
  onExport: () => void;
  exporting?: boolean;
  projectOptions?: SelectOption[];
  assigneeOptions?: SelectOption[];
  projectOptionsLoading?: boolean;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

export function OvertimeFilters({
  filters,
  onChange,
  onReset,
  onExport,
  exporting,
  projectOptions = [],
  assigneeOptions = [],
  projectOptionsLoading = false,
}: OvertimeFiltersProps) {
  const rangeValue: [Dayjs, Dayjs] | null =
    filters.fromDate && filters.toDate ? [dayjs(filters.fromDate), dayjs(filters.toDate)] : null;
  const hasDateRange = Boolean(filters.fromDate && filters.toDate);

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
          <label className={styles.label} htmlFor="ot-search">
            {OT_FILTER_LABELS.search}
          </label>
          <Input
            id="ot-search"
            allowClear
            value={filters.search ?? ''}
            placeholder={OT_FILTER_LABELS.searchPlaceholder}
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
            className={styles.search}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="ot-status">
            {OT_FILTER_LABELS.status}
          </label>
          <Select
            id="ot-status"
            placeholder={OT_FILTER_LABELS.statusPlaceholder}
            allowClear
            value={filters.status}
            onChange={(value) => onChange({ ...filters, status: value })}
            options={[...OT_STATUS_OPTIONS]}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="ot-date-range">
            {OT_FILTER_LABELS.dateRange}
          </label>
          <DatePicker.RangePicker
            id="ot-date-range"
            format={DATE_FORMAT}
            value={rangeValue}
            placeholder={['Khoảng ngày', '']}
            prefix={<CalendarOutlined className={styles.rangeIcon} aria-hidden />}
            suffixIcon={<DownOutlined className={styles.chevron} />}
            onChange={(dates) => {
              const fromDate = dates?.[0]?.format('YYYY-MM-DD');
              const toDate = dates?.[1]?.format('YYYY-MM-DD');
              onChange({
                ...filters,
                fromDate,
                toDate,
                // Project options depend on the date range; clear stale selection.
                projectId: undefined,
              });
            }}
            className={`${styles.range}${rangeValue ? '' : ` ${styles.rangeEmpty}`}`}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="ot-project">
            {OT_FILTER_LABELS.project}
          </label>
          <Select
            id="ot-project"
            placeholder={
              hasDateRange ? 'Dự án có OT trong khoảng ngày' : OT_FILTER_LABELS.projectPlaceholder
            }
            allowClear
            value={filters.projectId}
            onChange={(value) => onChange({ ...filters, projectId: value })}
            options={projectOptions}
            loading={projectOptionsLoading}
            notFoundContent={hasDateRange ? 'Không có dự án OT trong khoảng ngày' : undefined}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="ot-assignee">
            {OT_FILTER_LABELS.assignee}
          </label>
          <Select
            id="ot-assignee"
            placeholder={OT_FILTER_LABELS.assigneePlaceholder}
            allowClear
            value={filters.assigneeId}
            onChange={(value) => onChange({ ...filters, assigneeId: value })}
            options={assigneeOptions}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>
      </FilterSection>

      <Button
        icon={<DownloadOutlined />}
        onClick={onExport}
        loading={exporting}
        className={styles.export}
      >
        {OT_FILTER_LABELS.export}
      </Button>
    </div>
  );
}
