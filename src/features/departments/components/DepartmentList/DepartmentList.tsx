import { useMemo, useState } from 'react';
import { Button, Input } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useDebounce } from 'use-debounce';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import catalogStyles from '@/features/titles/styles/catalogList.module.scss';
import { useDepartmentList } from '../../hooks/useDepartmentList';
import type { Department } from '../../schemas/department.schema';
import { DepartmentFormModal } from '../DepartmentFormModal/DepartmentFormModal';
import { DepartmentTable } from '../DepartmentTable/DepartmentTable';

interface DepartmentListProps {
  catalogLayout?: boolean;
  /** When set with catalogLayout, create is driven by Catalog header. */
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function DepartmentList({
  catalogLayout = false,
  createOpen,
  onCreateOpenChange,
}: DepartmentListProps) {
  const [internalCreateOpen, setInternalCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebounce(search, 300);
  const { data, isLoading } = useDepartmentList();

  const isCreateOpen = catalogLayout ? Boolean(createOpen) : internalCreateOpen;
  const setCreateOpen = (open: boolean) => {
    if (catalogLayout) {
      onCreateOpenChange?.(open);
      return;
    }
    setInternalCreateOpen(open);
  };

  const rows = useMemo(() => {
    const items = data?.items ?? [];
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return items;
    return items.filter(
      (department) =>
        department.name.toLowerCase().includes(query) ||
        department.code.toLowerCase().includes(query) ||
        department.description.toLowerCase().includes(query),
    );
  }, [data?.items, debouncedSearch]);

  const table = (
    <DepartmentTable
      departments={rows}
      loading={isLoading}
      onEdit={setEditing}
      catalogLayout={catalogLayout}
    />
  );

  return (
    <>
      {catalogLayout ? (
        <>
          <div className={catalogStyles.bar}>
            <Input
              id="department-search"
              allowClear
              value={search}
              placeholder="Search departments..."
              prefix={<SearchOutlined aria-hidden />}
              onChange={(event) => setSearch(event.target.value)}
              className={catalogStyles.search}
              aria-label="Search departments"
            />
          </div>
          {table}
        </>
      ) : (
        <CardWrapper
          title="Departments"
          subtitle={`${data?.total ?? 0} total`}
          actions={
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              Create department
            </Button>
          }
        >
          {table}
        </CardWrapper>
      )}

      <DepartmentFormModal open={isCreateOpen} onClose={() => setCreateOpen(false)} />
      <DepartmentFormModal
        open={Boolean(editing)}
        department={editing}
        onClose={() => setEditing(null)}
      />
    </>
  );
}
