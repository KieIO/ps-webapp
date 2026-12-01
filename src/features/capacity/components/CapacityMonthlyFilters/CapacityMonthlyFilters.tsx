import { Button, Select } from 'antd';
import { DownOutlined, DownloadOutlined } from '@ant-design/icons';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { DEPARTMENT_OPTIONS } from '../../constants';
import type { CapacityMonthlyFilters as CapacityMonthlyFiltersValue } from '../../schemas/capacityMonthly.schema';
import type { UserDepartment } from '@/features/users/constants';
import { CapacityPeriodFilters } from '../CapacityPeriodFilters/CapacityPeriodFilters';
import styles from './CapacityMonthlyFilters.module.scss';

type MonthFilters = Extract<CapacityMonthlyFiltersValue, { mode: 'month' }>;

interface CapacityMonthlyFiltersProps {
  filters: MonthFilters;
  department?: UserDepartment;
  onChange: (filters: MonthFilters) => void;
  onDepartmentChange: (department: UserDepartment | undefined) => void;
  onExport: () => void;
  exporting?: boolean;
  exportDisabled?: boolean;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

const DEPARTMENT_FILTER_OPTIONS = DEPARTMENT_OPTIONS.map((option) => ({
  value: option.value,
  label:
    option.value === 'creative_hcm'
      ? 'Creative HCM'
      : option.value === 'creative_ag'
        ? 'Creative AG'
        : 'Project',
}));

export function CapacityMonthlyFilters({
  filters,
  department,
  onChange,
  onDepartmentChange,
  onExport,
  exporting,
  exportDisabled,
}: CapacityMonthlyFiltersProps) {
  return (
    <div className={styles.wrapper}>
      <FilterSection className={styles.filterSection}>
        <CapacityPeriodFilters
          filters={filters}
          onChange={(period) => {
            if (period.mode === 'month') onChange(period);
          }}
          monthChip
        />

        <div className={styles.field}>
          <label className={styles.label} htmlFor="capacity-monthly-department">
            Department
          </label>
          <Select
            id="capacity-monthly-department"
            placeholder="All departments"
            allowClear
            value={department}
            onChange={(value) => onDepartmentChange(value)}
            options={DEPARTMENT_FILTER_OPTIONS}
            suffixIcon={selectSuffix}
            className={styles.departmentSelect}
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
