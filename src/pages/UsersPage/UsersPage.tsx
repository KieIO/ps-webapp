import { useState } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { Navigate } from 'react-router-dom';
import { buildUserDetailPath } from '@/config/constants';
import { InviteUserModal } from '@/features/users/components/InviteUserModal/InviteUserModal';
import { UsersList } from '@/features/users/components/UsersList/UsersList';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import styles from './UsersPage.module.scss';

export default function UsersPage() {
  const { can } = usePermission();
  const actorId = useAppSelector((state) => state.auth.user?.id);
  const canManageUsers = can('MANAGE_USERS');
  const [inviteOpen, setInviteOpen] = useState(false);

  // Employees only see themselves — send them straight to their profile.
  if (!canManageUsers) {
    if (!actorId) return null;
    return <Navigate to={buildUserDetailPath(actorId)} replace />;
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Users"
        subtitle="Accounts, roles, and departments"
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            className={styles.inviteButton}
            onClick={() => setInviteOpen(true)}
          >
            Invite user
          </Button>
        }
      />

      <UsersList />

      <InviteUserModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </div>
  );
}
