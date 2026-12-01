import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { CapacityList } from '@/features/capacity/components/CapacityList/CapacityList';
import styles from './CapacityPage.module.scss';

export default function CapacityPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Staff capacity"
        subtitle="Assigned task points versus each person's capacity"
      />
      <CapacityList />
    </div>
  );
}
