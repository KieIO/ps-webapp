import { Tag } from 'antd';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { ROLE_LABELS, type Role } from '@/config/permissions';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { CardWrapper } from '@/shared/ui/CardWrapper/CardWrapper';
import { getRoleAccessSummary } from '../../utils/roleAccess';
import styles from './RoleAccessPreview.module.scss';

interface RoleAccessPreviewProps {
  role: Role;
}

export function RoleAccessPreview({ role }: RoleAccessPreviewProps) {
  const permissionConfig = useAppSelector((state) => state.permissionConfig.config);
  const { granted, denied } = getRoleAccessSummary(role, permissionConfig);

  return (
    <CardWrapper
      title="Access preview"
      subtitle={`Based on ${ROLE_LABELS[role]} — updates when you change the role`}
    >
      <div className={styles.section}>
        <h3 className={styles.heading}>Has access</h3>
        {granted.length === 0 ? (
          <p className={styles.empty}>No module access configured.</p>
        ) : (
          <ul className={styles.list}>
            {granted.map((entry) => (
              <li key={entry.moduleKey} className={styles.item}>
                <Tag color="success" className={styles.moduleTag}>
                  {entry.moduleLabel}
                </Tag>
                <span className={styles.actions}>{entry.actions.join(' · ')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.section}>
        <h3 className={styles.heading}>No access</h3>
        {denied.length === 0 ? (
          <p className={styles.empty}>This role can access every configured module.</p>
        ) : (
          <div className={styles.deniedTags}>
            {denied.map((entry) => (
              <Tag key={entry.moduleKey} className={styles.deniedTag}>
                {entry.moduleLabel}
                {entry.plannedPhase ? ` (${entry.plannedPhase})` : ''}
              </Tag>
            ))}
          </div>
        )}
      </div>

      <p className={styles.footer}>
        <Link to={ROUTES.ROLES}>Open full permission matrix</Link>
      </p>
    </CardWrapper>
  );
}
