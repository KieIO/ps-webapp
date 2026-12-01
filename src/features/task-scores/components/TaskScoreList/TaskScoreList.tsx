import { useMemo, useState } from 'react';
import { useDebounce } from 'use-debounce';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { useDepartmentOptions } from '@/features/departments/hooks/useDepartmentOptions';
import { useTaskScoreGroupOptions } from '../../hooks/useTaskScoreGroupOptions';
import { useTaskScoreList } from '../../hooks/useTaskScoreList';
import type { TaskScore, TaskScoreListFilters } from '../../schemas/taskScore.schema';
import { TaskScoreFilters } from '../TaskScoreFilters/TaskScoreFilters';
import { TaskScoreTable } from '../TaskScoreTable/TaskScoreTable';

const DEFAULT_FILTERS: TaskScoreListFilters = {};

interface TaskScoreListProps {
  onEdit: (item: TaskScore) => void;
  catalogLayout?: boolean;
}

export function TaskScoreList({ onEdit, catalogLayout = false }: TaskScoreListProps) {
  const [filters, setFilters] = useState<TaskScoreListFilters>(DEFAULT_FILTERS);
  const [debouncedSearch] = useDebounce(filters.search, 300);
  const { groupByCode } = useTaskScoreGroupOptions();
  const { labelByCode } = useDepartmentOptions();

  const queryFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch],
  );

  const { data, isLoading } = useTaskScoreList(queryFilters);

  const table = (
    <TaskScoreTable
      items={data?.items ?? []}
      groupByCode={groupByCode}
      loading={isLoading}
      onEdit={onEdit}
      catalogLayout={catalogLayout}
      departmentLabelByCode={labelByCode}
    />
  );

  return (
    <>
      <TaskScoreFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        catalogLayout={catalogLayout}
      />

      {catalogLayout ? (
        table
      ) : (
        <CardWrapper title="Task scores" subtitle={`${data?.total ?? 0} total`}>
          {table}
        </CardWrapper>
      )}
    </>
  );
}
