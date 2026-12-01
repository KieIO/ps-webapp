import { Input, Select } from 'antd';
import { DownOutlined, SearchOutlined } from '@ant-design/icons';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { DEPARTMENT_OPTIONS, ROLE_OPTIONS, STATUS_OPTIONS } from '../../constants';
import type { UserListFilters } from '../../schemas/user.schema';
import styles from './UserFilters.module.scss';

interface UserFiltersProps {
  filters: UserListFilters;
  onChange: (filters: UserListFilters) => void;
  total?: number;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

export function UserFilters({ filters, onChange, total = 0 }: UserFiltersProps) {
  return (
    <div className={styles.wrapper}>
      <FilterSection className={styles.filterSection}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="user-search">
            Search
          </label>
          <Input
            id="user-search"
            allowClear
            value={filters.search ?? ''}
            placeholder="Search by name or email"
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
            className={styles.search}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="user-role-filter">
            Role
          </label>
          <Select
            id="user-role-filter"
            placeholder="Role"
            allowClear
            value={filters.role}
            onChange={(value) => onChange({ ...filters, role: value })}
            options={ROLE_OPTIONS}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="user-status-filter">
            Status
          </label>
          <Select
            id="user-status-filter"
            placeholder="Status"
            allowClear
            value={filters.status}
            onChange={(value) => onChange({ ...filters, status: value })}
            options={STATUS_OPTIONS}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="user-department-filter">
            Department
          </label>
          <Select
            id="user-department-filter"
            placeholder="Department"
            allowClear
            value={filters.department}
            onChange={(value) => onChange({ ...filters, department: value })}
            options={DEPARTMENT_OPTIONS}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>
      </FilterSection>

      <p className={styles.count} aria-live="polite">
        {total} {total === 1 ? 'user' : 'users'}
      </p>
    </div>
  );
}
