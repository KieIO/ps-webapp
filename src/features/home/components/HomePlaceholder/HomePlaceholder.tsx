import { ROLE_LABELS, type Role } from '@/config/permissions';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import styles from './HomePlaceholder.module.scss';

interface HomePlaceholderProps {
  role: Role;
}

/**
 * Fallback Home for roles without a dedicated dashboard (e.g. Admin).
 * Leadership → `HomeDashboard`.
 * Employee / PM / CM cannot access `/home`.
 */
export function HomePlaceholder({ role }: HomePlaceholderProps) {
  const roleLabel = ROLE_LABELS[role];

  return (
    <div className={styles.root}>
      <PageHeader title="Home" subtitle={`${roleLabel} · layout coming soon`} />
      <CardWrapper title="Coming soon">
        <p className={styles.copy}>
          The Home page for <strong>{roleLabel}</strong> is still being designed. You can still use{' '}
          <strong>Project Tracker</strong> and <strong>Task management</strong> from the sidebar.
        </p>
      </CardWrapper>
    </div>
  );
}
