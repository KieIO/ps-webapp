import { Input, Select } from 'antd';
import { DownOutlined, SearchOutlined } from '@ant-design/icons';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { useDepartmentOptions } from '@/features/departments/hooks/useDepartmentOptions';
import catalogStyles from '@/features/titles/styles/catalogList.module.scss';
import { useTaskScoreGroupOptions } from '../../hooks/useTaskScoreGroupOptions';
import type { TaskScoreListFilters } from '../../schemas/taskScore.schema';
import styles from './TaskScoreFilters.module.scss';

interface TaskScoreFiltersProps {
  filters: TaskScoreListFilters;
  onChange: (filters: TaskScoreListFilters) => void;
  onReset: () => void;
  catalogLayout?: boolean;
}

const selectSuffix = <DownOutlined style={{ fontSize: 12 }} />;

export function TaskScoreFilters({
  filters,
  onChange,
  onReset,
  catalogLayout = false,
}: TaskScoreFiltersProps) {
  const { options, isLoading } = useTaskScoreGroupOptions();
  const {
    options: departmentOptions,
    labelByCode,
    isLoading: departmentsLoading,
  } = useDepartmentOptions({ enabled: catalogLayout });

  const selectedGroupLabel =
    options.find((option) => option.value === filters.group)?.label ?? 'All';
  const selectedDepartmentLabel = filters.department
    ? (labelByCode[filters.department] ?? filters.department)
    : 'All';

  if (catalogLayout) {
    return (
      <div className={catalogStyles.bar}>
        <Input
          id="task-score-search"
          allowClear
          value={filters.search ?? ''}
          placeholder="Search task types..."
          prefix={<SearchOutlined aria-hidden />}
          onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
          className={catalogStyles.search}
          aria-label="Search task types"
        />

        <div className={catalogStyles.chips}>
          <Select
            id="task-score-group-filter"
            allowClear
            loading={isLoading}
            value={filters.group}
            onChange={(value) => onChange({ ...filters, group: value })}
            options={options}
            suffixIcon={selectSuffix}
            className={catalogStyles.chipSelect}
            popupMatchSelectWidth={false}
            placeholder={`Group: ${selectedGroupLabel}`}
            labelRender={() => `Group: ${selectedGroupLabel}`}
            aria-label="Filter by group"
          />
          <Select
            id="task-score-department-filter"
            allowClear
            loading={departmentsLoading}
            value={filters.department}
            onChange={(value) => onChange({ ...filters, department: value })}
            options={departmentOptions}
            suffixIcon={selectSuffix}
            className={catalogStyles.chipSelect}
            popupMatchSelectWidth={false}
            placeholder={`Department: ${selectedDepartmentLabel}`}
            labelRender={() => `Department: ${selectedDepartmentLabel}`}
            aria-label="Filter by department"
          />
        </div>
      </div>
    );
  }

  return (
    <FilterSection onReset={onReset}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="task-score-search">
          Search
        </label>
        <Input.Search
          id="task-score-search"
          placeholder="Search by task name"
          allowClear
          value={filters.search ?? ''}
          onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
          className={styles.search}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="task-score-group-filter">
          Group
        </label>
        <Select
          id="task-score-group-filter"
          placeholder="All groups"
          allowClear
          loading={isLoading}
          value={filters.group}
          onChange={(value) => onChange({ ...filters, group: value })}
          options={options}
          className={styles.select}
        />
      </div>
    </FilterSection>
  );
}
