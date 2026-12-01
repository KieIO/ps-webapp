import { useMemo, useState } from 'react';
import { Button, Input, Select } from 'antd';
import { DownOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useDebounce } from 'use-debounce';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { useDepartmentList } from '@/features/departments/hooks/useDepartmentList';
import { CreateJobGroupModal } from '../CreateJobGroupModal/CreateJobGroupModal';
import { JobGroupTable } from '../JobGroupTable/JobGroupTable';
import { useJobGroupList } from '../../hooks/useJobGroupList';
import { useJobTitleList } from '../../hooks/useJobTitleList';
import catalogStyles from '../../styles/catalogList.module.scss';

interface JobGroupListProps {
  catalogLayout?: boolean;
}

const selectSuffix = <DownOutlined style={{ fontSize: 12 }} />;

export function JobGroupList({ catalogLayout = false }: JobGroupListProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string | undefined>();
  const [debouncedSearch] = useDebounce(search, 300);

  const { data, isLoading } = useJobGroupList();
  const { data: titlesData, isLoading: titlesLoading } = useJobTitleList(
    {},
    { enabled: catalogLayout },
  );
  const { data: departmentsData, isLoading: departmentsLoading } = useDepartmentList();

  const departmentNameByCode = useMemo(() => {
    const map = new Map<string, string>();
    departmentsData?.items.forEach((entry) => {
      map.set(entry.code, entry.name);
    });
    return map;
  }, [departmentsData?.items]);

  const titleCountByGroupId = useMemo(() => {
    const counts = new Map<string, number>();
    titlesData?.items.forEach((title) => {
      counts.set(title.jobGroupId, (counts.get(title.jobGroupId) ?? 0) + 1);
    });
    return counts;
  }, [titlesData?.items]);

  const selectedDepartmentLabel = department
    ? (departmentNameByCode.get(department) ?? department)
    : 'All';

  const rows = useMemo(() => {
    const items = data?.items ?? [];
    const query = debouncedSearch.trim().toLowerCase();
    const filtered = items.filter((group) => {
      if (department && group.department !== department) return false;
      if (!query) return true;
      return group.label.toLowerCase().includes(query) || group.code.toLowerCase().includes(query);
    });

    return filtered.map((group) => ({
      ...group,
      titleCount: catalogLayout ? (titleCountByGroupId.get(group.id) ?? 0) : undefined,
      departmentName: group.department
        ? (departmentNameByCode.get(group.department) ?? group.department)
        : null,
    }));
  }, [
    catalogLayout,
    data?.items,
    debouncedSearch,
    department,
    departmentNameByCode,
    titleCountByGroupId,
  ]);

  const table = (
    <JobGroupTable
      groups={rows}
      loading={isLoading || titlesLoading || departmentsLoading}
      catalogLayout={catalogLayout}
    />
  );

  if (catalogLayout) {
    return (
      <>
        <div className={catalogStyles.bar}>
          <Input
            id="job-group-search"
            allowClear
            value={search}
            placeholder="Search job title groups..."
            prefix={<SearchOutlined aria-hidden />}
            onChange={(event) => setSearch(event.target.value)}
            className={catalogStyles.search}
            aria-label="Search job title groups"
          />
          <div className={catalogStyles.chips}>
            <Select
              id="job-group-department-filter"
              allowClear
              value={department}
              onChange={(value) => setDepartment(value)}
              options={
                departmentsData?.items.map((entry) => ({
                  value: entry.code,
                  label: entry.name,
                })) ?? []
              }
              suffixIcon={selectSuffix}
              className={catalogStyles.chipSelect}
              popupMatchSelectWidth={false}
              placeholder={`Department: ${selectedDepartmentLabel}`}
              labelRender={() => `Department: ${selectedDepartmentLabel}`}
              aria-label="Filter by department"
            />
          </div>
        </div>
        {table}
      </>
    );
  }

  return (
    <>
      <CardWrapper
        title="Job groups"
        subtitle={`${data?.total ?? 0} total`}
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            Create job group
          </Button>
        }
      >
        {table}
      </CardWrapper>

      <CreateJobGroupModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
