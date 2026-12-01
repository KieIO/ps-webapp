import { Input, Select } from 'antd';
import { DownOutlined, FilterOutlined, SearchOutlined } from '@ant-design/icons';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { useClientList } from '@/features/clients/hooks/useClients';
import { useProjectHeadNameOptions, useProjectPmOptions } from '../../hooks/useProjectList';
import { PROJECT_LEVEL_OPTIONS, PROJECT_FILTER_LABELS, STATUS_OPTIONS } from '../../constants';
import type { ProjectListFilters } from '../../schemas/project.schema';
import styles from './ProjectFilters.module.scss';

interface ProjectFiltersProps {
  filters: ProjectListFilters;
  onChange: (filters: ProjectListFilters) => void;
  onReset: () => void;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

export function ProjectFilters({ filters, onChange, onReset }: ProjectFiltersProps) {
  const { data: clientList } = useClientList();
  const clientOptions = clientList?.items ?? [];
  const { data: pmOptions = [] } = useProjectPmOptions();
  const { data: headNameOptions = [] } = useProjectHeadNameOptions();

  return (
    <div className={styles.wrapper}>
      <FilterSection
        onReset={onReset}
        resetLabel="Filters"
        resetIcon={<FilterOutlined />}
        className={styles.filterSection}
        resetClassName={styles.filterButton}
      >
        <div className={styles.field}>
          <label className={styles.label} htmlFor="project-search">
            {PROJECT_FILTER_LABELS.search}
          </label>
          <Input
            id="project-search"
            allowClear
            value={filters.search ?? ''}
            placeholder={PROJECT_FILTER_LABELS.searchPlaceholder}
            prefix={<SearchOutlined className={styles.searchIcon} aria-hidden />}
            onChange={(event) => onChange({ ...filters, search: event.target.value || undefined })}
            className={styles.search}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="project-status-filter">
            {PROJECT_FILTER_LABELS.status}
          </label>
          <Select
            id="project-status-filter"
            placeholder={PROJECT_FILTER_LABELS.statusPlaceholder}
            allowClear
            value={filters.status}
            onChange={(value) => onChange({ ...filters, status: value })}
            options={[...STATUS_OPTIONS]}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="project-client-filter">
            {PROJECT_FILTER_LABELS.client}
          </label>
          <Select
            id="project-client-filter"
            placeholder={PROJECT_FILTER_LABELS.clientPlaceholder}
            allowClear
            value={filters.clientId}
            onChange={(value) => onChange({ ...filters, clientId: value })}
            options={clientOptions.map((client) => ({
              value: client.id,
              label: client.name,
            }))}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="project-pm-filter">
            {PROJECT_FILTER_LABELS.pm}
          </label>
          <Select
            id="project-pm-filter"
            placeholder={PROJECT_FILTER_LABELS.pmPlaceholder}
            allowClear
            value={filters.pmCode}
            onChange={(value) => onChange({ ...filters, pmCode: value })}
            options={pmOptions.map((pm) => ({
              value: pm.code,
              label: pm.name,
            }))}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="project-head-filter">
            {PROJECT_FILTER_LABELS.headName}
          </label>
          <Select
            id="project-head-filter"
            placeholder={PROJECT_FILTER_LABELS.headPlaceholder}
            allowClear
            value={filters.headName}
            onChange={(value) => onChange({ ...filters, headName: value })}
            options={headNameOptions.map((name) => ({ value: name, label: name }))}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="project-level-filter">
            {PROJECT_FILTER_LABELS.level}
          </label>
          <Select
            id="project-level-filter"
            placeholder={PROJECT_FILTER_LABELS.levelPlaceholder}
            allowClear
            value={filters.projectLevel}
            onChange={(value) => onChange({ ...filters, projectLevel: value })}
            options={[...PROJECT_LEVEL_OPTIONS]}
            suffixIcon={selectSuffix}
            className={styles.select}
            popupMatchSelectWidth={false}
          />
        </div>
      </FilterSection>
    </div>
  );
}
