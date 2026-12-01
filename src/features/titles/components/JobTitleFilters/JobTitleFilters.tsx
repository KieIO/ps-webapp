import { Input, Select } from 'antd';
import { DownOutlined, SearchOutlined } from '@ant-design/icons';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { useJobGroupList } from '../../hooks/useJobGroupList';
import { useJobLevelList } from '../../hooks/useJobLevelList';
import type { JobTitleListFilters } from '../../schemas/title.schema';
import catalogStyles from '../../styles/catalogList.module.scss';
import styles from './JobTitleFilters.module.scss';

interface JobTitleFiltersProps {
  filters: JobTitleListFilters;
  onChange: (filters: JobTitleListFilters) => void;
  onReset?: () => void;
  /** Figma catalog chrome: search + pill chips, no Reset / field labels. */
  catalogLayout?: boolean;
  /** Capacity formula page: search + group chip only. */
  hideLevelFilter?: boolean;
}

const selectSuffix = <DownOutlined style={{ fontSize: 12 }} />;

export function JobTitleFilters({
  filters,
  onChange,
  onReset,
  catalogLayout = false,
  hideLevelFilter = false,
}: JobTitleFiltersProps) {
  const { data: levels } = useJobLevelList();
  const { data: groups } = useJobGroupList();

  const selectedLevelLabel =
    levels?.items.find((level) => level.id === filters.jobLevelId)?.label ?? 'All';
  const selectedGroupLabel =
    groups?.items.find((group) => group.id === filters.jobGroupId)?.label ?? 'All';

  if (catalogLayout) {
    return (
      <div className={catalogStyles.bar}>
        <Input
          id="title-search"
          allowClear
          value={filters.search ?? ''}
          placeholder="Search code or title..."
          prefix={<SearchOutlined aria-hidden />}
          onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
          className={catalogStyles.search}
          aria-label="Search code or title"
        />

        <div className={catalogStyles.chips}>
          {hideLevelFilter ? null : (
            <Select
              id="title-level-filter"
              allowClear
              value={filters.jobLevelId}
              onChange={(value) => onChange({ ...filters, jobLevelId: value })}
              options={levels?.items.map((level) => ({ value: level.id, label: level.label }))}
              suffixIcon={selectSuffix}
              className={catalogStyles.chipSelect}
              popupMatchSelectWidth={false}
              placeholder={`Job level: ${selectedLevelLabel}`}
              labelRender={() => `Job level: ${selectedLevelLabel}`}
              aria-label="Filter by job level"
            />
          )}
          <Select
            id="title-group-filter"
            allowClear
            value={filters.jobGroupId}
            onChange={(value) => onChange({ ...filters, jobGroupId: value })}
            options={groups?.items.map((group) => ({ value: group.id, label: group.label }))}
            suffixIcon={selectSuffix}
            className={catalogStyles.chipSelect}
            popupMatchSelectWidth={false}
            placeholder={`Group: ${selectedGroupLabel}`}
            labelRender={() => `Group: ${selectedGroupLabel}`}
            aria-label="Filter by job title group"
          />
        </div>
      </div>
    );
  }

  return (
    <FilterSection onReset={onReset}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="title-search">
          Search
        </label>
        <Input.Search
          id="title-search"
          placeholder="Search by code or title"
          allowClear
          value={filters.search ?? ''}
          onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
          className={styles.legacySearch}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="title-level-filter">
          Job level
        </label>
        <Select
          id="title-level-filter"
          placeholder="All levels"
          allowClear
          value={filters.jobLevelId}
          onChange={(value) => onChange({ ...filters, jobLevelId: value })}
          options={
            levels?.items.map((level) => ({
              value: level.id,
              label: `${level.code} — ${level.label}`,
            })) ?? []
          }
          className={styles.legacySelect}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="title-group-filter">
          Job group
        </label>
        <Select
          id="title-group-filter"
          placeholder="All groups"
          allowClear
          value={filters.jobGroupId}
          onChange={(value) => onChange({ ...filters, jobGroupId: value })}
          options={
            groups?.items.map((group) => ({
              value: group.id,
              label: `${group.code} — ${group.label}`,
            })) ?? []
          }
          className={styles.legacySelect}
        />
      </div>
    </FilterSection>
  );
}
