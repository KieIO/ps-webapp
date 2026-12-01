import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useUser } from '@/features/users/hooks/useUser';
import { canEditUserProfile } from '@/features/users/utils/userProfileAccess';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { useShellBreadcrumbTrail } from '@/shared/layout/ShellBreadcrumbContext';
import { buildUserDetailBreadcrumb } from '@/shared/layout/utils/shellBreadcrumb';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { UserDetailForm } from '@/features/users/components/UserDetailForm/UserDetailForm';

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can, role } = usePermission();
  const actorId = useAppSelector((state) => state.auth.user?.id);
  const canManageUsers = can('MANAGE_USERS');
  const canEdit = id ? canEditUserProfile(role, actorId, id, canManageUsers) : false;
  const { data: user } = useUser(id ?? '');

  const crumbs = useMemo(() => buildUserDetailBreadcrumb(user?.name), [user?.name]);
  useShellBreadcrumbTrail(crumbs);

  return (
    <div>
      <PageHeader
        title="User profile"
        subtitle={canEdit ? 'View and update this profile' : 'View this profile'}
      />

      {id ? <UserDetailForm userId={id} /> : null}
    </div>
  );
}
