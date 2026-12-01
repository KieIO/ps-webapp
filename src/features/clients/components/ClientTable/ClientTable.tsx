import { Button, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link, useNavigate } from 'react-router-dom';
import { buildClientDetailPath } from '@/config/constants';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import { RowOverflowMenu } from '@/shared/ui/RowOverflowMenu/RowOverflowMenu';
import { TableWrapper } from '@/shared/ui/TableWrapper/TableWrapper';
import { CatalogEditIcon } from '@/features/titles/components/CatalogIcons';
import catalogStyles from '@/features/titles/styles/catalogList.module.scss';
import { getCatalogPagination } from '@/features/titles/utils/catalogPagination';
import clientDockIcon from '../../assets/client-dock-icon.png';
import { useDeleteClient } from '../../hooks/useClients';
import type { Client } from '../../schemas/client.schema';
import styles from './ClientTable.module.scss';

interface ClientTableProps {
  clients: Client[];
  loading: boolean;
  onEdit: (client: Client) => void;
}

function clientSinceLabel(createdAt?: string): string | null {
  if (!createdAt) return null;
  const year = new Date(createdAt).getFullYear();
  if (!Number.isFinite(year) || year < 1970) return null;
  return `Client since ${year}`;
}

export function ClientTable({ clients, loading, onEdit }: ClientTableProps) {
  const navigate = useNavigate();
  const { mutate: deleteClient, isPending, variables: deletingId } = useDeleteClient();

  const columns: ColumnsType<Client> = [
    {
      title: 'Client',
      key: 'client',
      sorter: (a, b) => a.name.localeCompare(b.name, 'vi'),
      render: (_, client) => {
        const since = clientSinceLabel(client.createdAt);
        return (
          <div className={styles.clientCell}>
            <img
              src={clientDockIcon}
              alt=""
              className={styles.icon}
              width={32}
              height={32}
              aria-hidden
            />
            <div className={styles.clientText}>
              <Link to={buildClientDetailPath(client.id)} className={styles.nameLink}>
                {client.name}
              </Link>
              {since ? <p className={styles.meta}>{since}</p> : null}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Active projects',
      key: 'activeProjectCount',
      width: 160,
      align: 'right',
      render: (_, client) => (
        <span className={catalogStyles.countCell}>{client.activeProjectCount ?? 0}</span>
      ),
    },
    {
      title: '',
      key: 'actions',
      width: 96,
      align: 'right',
      render: (_, client) => (
        <div className={catalogStyles.rowActions}>
          <Button
            type="text"
            size="small"
            icon={<CatalogEditIcon />}
            aria-label={`Edit ${client.name}`}
            className={catalogStyles.iconAction}
            onClick={() => onEdit(client)}
          />
          <RowOverflowMenu
            ariaLabel={`More actions for ${client.name}`}
            items={[
              {
                key: 'view',
                label: 'View details',
                onClick: () => navigate(buildClientDetailPath(client.id)),
              },
            ]}
            destructiveItems={[
              {
                key: 'delete',
                label: 'Delete',
                danger: true,
                disabled: isPending && deletingId === client.id,
                onClick: () =>
                  openConfirmModal({
                    title: `Delete "${client.name}"?`,
                    content: 'Only unused clients can be removed.',
                    okText: 'Delete',
                    cancelText: 'Cancel',
                    tone: 'danger',
                    onOk: () => deleteClient(client.id),
                  }),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <TableWrapper
      loading={loading}
      isEmpty={!loading && clients.length === 0}
      emptyTitle="No clients found"
      emptyDescription="Create a client to use on projects."
    >
      <Table
        className={catalogStyles.table}
        rowKey="id"
        columns={columns}
        dataSource={clients}
        pagination={getCatalogPagination('clients', catalogStyles.pagination)}
      />
    </TableWrapper>
  );
}
