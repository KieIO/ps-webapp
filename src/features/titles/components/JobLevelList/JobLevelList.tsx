import { useMemo, useState } from 'react';
import { Button, Input } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useDebounce } from 'use-debounce';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { CreateJobLevelModal } from '../CreateJobLevelModal/CreateJobLevelModal';
import { JobLevelTable } from '../JobLevelTable/JobLevelTable';
import { useJobLevelList } from '../../hooks/useJobLevelList';
import { useJobTitleList } from '../../hooks/useJobTitleList';
import catalogStyles from '../../styles/catalogList.module.scss';

interface JobLevelListProps {
  catalogLayout?: boolean;
}

export function JobLevelList({ catalogLayout = false }: JobLevelListProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebounce(search, 300);

  const { data, isLoading } = useJobLevelList();
  const { data: titlesData, isLoading: titlesLoading } = useJobTitleList(
    {},
    { enabled: catalogLayout },
  );

  const titleCountByLevelId = useMemo(() => {
    const counts = new Map<string, number>();
    titlesData?.items.forEach((title) => {
      counts.set(title.jobLevelId, (counts.get(title.jobLevelId) ?? 0) + 1);
    });
    return counts;
  }, [titlesData?.items]);

  const rows = useMemo(() => {
    const items = data?.items ?? [];
    const query = debouncedSearch.trim().toLowerCase();
    const filtered = query
      ? items.filter(
          (level) =>
            level.label.toLowerCase().includes(query) || level.code.toLowerCase().includes(query),
        )
      : items;

    if (!catalogLayout) return filtered;

    return filtered.map((level) => ({
      ...level,
      titleCount: titleCountByLevelId.get(level.id) ?? 0,
    }));
  }, [catalogLayout, data?.items, debouncedSearch, titleCountByLevelId]);

  const table = (
    <JobLevelTable
      levels={rows}
      loading={isLoading || (catalogLayout && titlesLoading)}
      catalogLayout={catalogLayout}
    />
  );

  if (catalogLayout) {
    return (
      <>
        <div className={catalogStyles.bar}>
          <Input
            id="job-level-search"
            allowClear
            value={search}
            placeholder="Search job levels..."
            prefix={<SearchOutlined aria-hidden />}
            onChange={(event) => setSearch(event.target.value)}
            className={catalogStyles.search}
            aria-label="Search job levels"
          />
        </div>
        {table}
      </>
    );
  }

  return (
    <>
      <CardWrapper
        title="Job levels"
        subtitle={`${data?.total ?? 0} total`}
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            Create job level
          </Button>
        }
      >
        {table}
      </CardWrapper>

      <CreateJobLevelModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}
