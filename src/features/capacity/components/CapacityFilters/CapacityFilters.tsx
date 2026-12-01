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

const PERIOD_MODE_OPTIONS = [
  { value: 'date', label: 'Day' },
  { value: 'month', label: 'Month' },
  { value: 'range', label: 'Date range' },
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
            Search staff
          </label>
          <Input
            id="capacity-search"
            allowClear
            value={search}
            placeholder="Search staff…"
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onSearchChange(event.target.value)}
            className={styles.search}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="capacity-period-mode">
            View period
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
            Department
          </label>
          <Select
            id="capacity-department-filter"
            placeholder="All departments"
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
            Work status
          </label>
          <Select
            id="capacity-work-status-filter"
            placeholder="All statuses"
            allowClear
            value={filters.workStatus}
            onChange={(value) => onChange({ ...filters, workStatus: value })}
            options={WORK_STATUS_OPTIONS}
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
        Export Excel
      </Button>
    </div>
  );
}
