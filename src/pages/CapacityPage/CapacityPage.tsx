import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { CapacityList } from '@/features/capacity/components/CapacityList/CapacityList';
import styles from './CapacityPage.module.scss';

export default function CapacityPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Capacity theo nhân sự"
        subtitle="Điểm task đã nhận so với capacity của từng người"
      />
      <CapacityList />
    </div>
  );
}
