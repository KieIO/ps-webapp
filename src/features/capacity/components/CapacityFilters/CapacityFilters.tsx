import { Button, Input, Select } from 'antd';
import { DownOutlined, DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { DEPARTMENT_OPTIONS, WORK_STATUS_OPTIONS } from '../../constants';
import type { CapacityListFilters } from '../../schemas/capacity.schema';
import { resolveCapacityListAnchorDate } from '../../utils/capacityListPeriod';
import {
  applyCapacityListPeriodChange,
  getCapacityListPeriod,
} from '../../utils/capacityPeriodFilters';
import { CapacityPeriodFilters } from '../CapacityPeriodFilters/CapacityPeriodFilters';
import styles from './CapacityFilters.module.scss';

interface CapacityFiltersProps {
  filters: CapacityListFilters;
  search: string;
  onChange: (filters: CapacityListFilters) => void;
  onSearchChange: (search: string) => void;
  onExport: () => void;
  exporting?: boolean;
  exportDisabled?: boolean;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

const WORK_STATUS_FILTER_OPTIONS = WORK_STATUS_OPTIONS.map((option) => ({
  ...option,
  label: option.value === 'working' ? 'Đang làm' : 'Nghỉ',
}));

const PERIOD_MODE_OPTIONS = [
  { value: 'date', label: 'Ngày' },
  { value: 'month', label: 'Tháng' },
  { value: 'range', label: 'Khoảng ngày' },
] as const;

export function CapacityFilters({
  filters,
  search,
  onChange,
  onSearchChange,
  onExport,
  exporting,
  exportDisabled,
}: CapacityFiltersProps) {
  const handleModeChange = (mode: string) => {
    const anchor = resolveCapacityListAnchorDate(filters);

    if (mode === 'month') {
      onChange(
        applyCapacityListPeriodChange(filters, {
          mode: 'month',
          year: anchor.year(),
          month: anchor.month() + 1,
        }),
      );
      return;
    }

    if (mode === 'range') {
      onChange(
        applyCapacityListPeriodChange(filters, {
          mode: 'range',
          startDate: anchor.startOf('month').format('YYYY-MM-DD'),
          endDate: anchor.endOf('month').format('YYYY-MM-DD'),
        }),
      );
      return;
    }

    onChange({
      department: filters.department,
      workStatus: filters.workStatus,
      mode: 'date',
      date: anchor.format('YYYY-MM-DD'),
    });
  };

  return (
    <div className={styles.wrapper}>
      <FilterSection className={styles.filterSection}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="capacity-search">
            Tìm nhân sự
          </label>
          <Input
            id="capacity-search"
            allowClear
            value={search}
            placeholder="Tìm nhân sự…"
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onSearchChange(event.target.value)}
            className={styles.search}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="capacity-period-mode">
            Kỳ xem
          </label>
          <Select
            id="capacity-period-mode"
            value={filters.mode}
            onChange={handleModeChange}
            options={[...PERIOD_MODE_OPTIONS]}
            suffixIcon={selectSuffix}
            className={styles.modeSelect}
            popupMatchSelectWidth={false}
          />
        </div>

        <CapacityPeriodFilters
          filters={getCapacityListPeriod(filters)}
          onChange={(period) => onChange(applyCapacityListPeriodChange(filters, period))}
          monthPickerId="capacity-daily-month-filter"
          rangePickerId="capacity-daily-range-filter"
          datePickerId="capacity-daily-date-filter"
          todayPrefix
        />

        <div className={styles.field}>
          <label className={styles.label} htmlFor="capacity-department-filter">
            Phòng ban
          </label>
          <Select
            id="capacity-department-filter"
            placeholder="Phòng ban"
            allowClear
            value={filters.department}
            onChange={(value) => onChange({ ...filters, department: value })}
            options={DEPARTMENT_OPTIONS}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="capacity-work-status-filter">
            Trạng thái làm việc
          </label>
          <Select
            id="capacity-work-status-filter"
            placeholder="Trạng thái làm việc"
            allowClear
            value={filters.workStatus}
            onChange={(value) => onChange({ ...filters, workStatus: value })}
            options={WORK_STATUS_FILTER_OPTIONS}
            suffixIcon={selectSuffix}
            className={styles.statusSelect}
            popupMatchSelectWidth={false}
          />
        </div>
      </FilterSection>

      <Button
        icon={<DownloadOutlined />}
        onClick={onExport}
        loading={exporting}
        disabled={exportDisabled}
        className={styles.export}
      >
        Xuất Excel
      </Button>
    </div>
  );
}
