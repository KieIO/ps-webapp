import { useState } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { ROUTES } from '@/config/constants';
import { ClientList } from '@/features/clients/components/ClientList/ClientList';
import styles from './ClientManagementPage.module.scss';

export default function ClientManagementPage() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div>
      <PageHeader
        title="Client management"
        subtitle="Manage clients used on projects"
        breadcrumb={[
          { label: 'Settings', path: ROUTES.SETTINGS_GENERAL },
          { label: 'Client management' },
        ]}
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            className={styles.createButton}
            onClick={() => setCreateOpen(true)}
          >
            Add client
          </Button>
        }
      />
      <ClientList createOpen={createOpen} onCreateOpenChange={setCreateOpen} />
    </div>
  );
}
