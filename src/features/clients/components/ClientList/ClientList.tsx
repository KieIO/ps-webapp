import { useMemo, useState } from 'react';
import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useDebounce } from 'use-debounce';
import catalogStyles from '@/features/titles/styles/catalogList.module.scss';
import { useClientList } from '../../hooks/useClients';
import type { Client } from '../../schemas/client.schema';
import { ClientFormModal } from '../ClientFormModal/ClientFormModal';
import { ClientTable } from '../ClientTable/ClientTable';

interface ClientListProps {
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function ClientList({ createOpen, onCreateOpenChange }: ClientListProps) {
  const [internalCreateOpen, setInternalCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebounce(search, 300);
  const { data, isLoading } = useClientList();

  const isCreateOpen = createOpen !== undefined ? createOpen : internalCreateOpen;
  const setCreateOpen = (open: boolean) => {
    if (onCreateOpenChange) {
      onCreateOpenChange(open);
      return;
    }
    setInternalCreateOpen(open);
  };

  const rows = useMemo(() => {
    const items = data?.items ?? [];
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return items;
    return items.filter((client) => client.name.toLowerCase().includes(query));
  }, [data?.items, debouncedSearch]);

  const openEdit = (client: Client) => {
    setEditing(client);
  };

  const closeCreate = () => setCreateOpen(false);
  const closeEdit = () => setEditing(null);

  return (
    <>
      <div className={catalogStyles.bar}>
        <Input
          id="client-search"
          allowClear
          value={search}
          placeholder="Search clients..."
          prefix={<SearchOutlined aria-hidden />}
          onChange={(event) => setSearch(event.target.value)}
          className={catalogStyles.search}
          aria-label="Search clients"
        />
      </div>

      <ClientTable clients={rows} loading={isLoading} onEdit={openEdit} />

      <ClientFormModal open={isCreateOpen} onClose={closeCreate} />
      <ClientFormModal open={Boolean(editing)} client={editing} onClose={closeEdit} />
    </>
  );
}
