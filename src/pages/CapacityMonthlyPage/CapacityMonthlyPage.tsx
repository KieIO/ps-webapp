import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { CapacityMonthlyList } from '@/features/capacity/components/CapacityMonthlyList/CapacityMonthlyList';
import styles from './CapacityMonthlyPage.module.scss';

export default function CapacityMonthlyPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Capacity theo tháng"
        subtitle="Mức sử dụng capacity theo ngày và phòng ban, so với mục tiêu 80%"
      />
      <CapacityMonthlyList />
    </div>
  );
}
