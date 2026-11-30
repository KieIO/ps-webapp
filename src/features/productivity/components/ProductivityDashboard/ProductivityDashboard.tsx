import { useState } from 'react';
import { Alert, Button, DatePicker, Select, Skeleton, message } from 'antd';
import { CalendarOutlined, DownOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import {
  OverallMetricGrid,
  type CapacityMixItem,
} from '@/features/home/components/OverallMetricGrid/OverallMetricGrid';
import { FilterSection } from '@/shared/ui/FilterSection/FilterSection';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { useProductivityDashboard } from '../../hooks/useProductivityDashboard';
import { useProductivityRanking } from '../../hooks/useProductivityRanking';
import type { ProductivityMixMetric } from '../../schemas/productivityDashboard.schema';
import { exportProductivityRankingToCsv } from '../../utils/exportProductivityRanking';
import { ProductivityChartsSection } from '../ProductivityChartsSection/ProductivityChartsSection';
import { ProductivityExtraMetrics } from '../ProductivityExtraMetrics/ProductivityExtraMetrics';
import { ProductivityQualityCard } from '../ProductivityQualityCard/ProductivityQualityCard';
import {
  ProductivityRankingTable,
  type DepartmentFilter,
} from '../ProductivityRankingTable/ProductivityRankingTable';
import styles from './ProductivityDashboard.module.scss';

const formatCount = new Intl.NumberFormat('vi-VN');

const selectSuffix = <DownOutlined className={styles.chevron} />;

function mixItem(
  label: string,
  metric: ProductivityMixMetric,
  explanation: string,
  hintWhenAvailable: (metric: ProductivityMixMetric) => string,
  emptyHint?: string,
): CapacityMixItem {
  return {
    label,
    metric,
    explanation,
    hint:
      metric.available && metric.total > 0
        ? hintWhenAvailable(metric)
        : (emptyHint ?? metric.message ?? 'Chưa có dữ liệu'),
  };
}

export function ProductivityDashboard() {
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const [departmentFilter, setDepartmentFilter] = useState<DepartmentFilter>('all');
  const [exporting, setExporting] = useState(false);
  const period = { year: selectedMonth.year(), month: selectedMonth.month() + 1 };
  const dashboardQuery = useProductivityDashboard(period);
  const rankingQuery = useProductivityRanking(period);
  const data = dashboardQuery.data;
  const rankingRows = rankingQuery.data?.ranking ?? [];

  const handleExport = () => {
    const rows =
      departmentFilter === 'all'
        ? rankingRows
        : rankingRows.filter((row) => row.displayDepartment === departmentFilter);

    if (rows.length === 0) {
      message.warning('Không có dữ liệu nhân sự để xuất.');
      return;
    }

    setExporting(true);
    try {
      exportProductivityRankingToCsv(rows, period);
      message.success('Đã tải file xuất.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={styles.root}>
      <PageHeader
        title="Báo cáo năng suất"
        subtitle={`Capacity, output và chất lượng theo phòng ban trong tháng ${selectedMonth.format('M/YYYY')}`}
      />

      <div className={styles.controlBar}>
        <FilterSection className={styles.filterSection}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="productivity-month-filter">
              Tháng
            </label>
            <DatePicker
              id="productivity-month-filter"
              picker="month"
              allowClear={false}
              value={selectedMonth}
              format="[Tháng] M/YYYY"
              prefix={<CalendarOutlined className={styles.pickerIcon} aria-hidden />}
              suffixIcon={<DownOutlined className={styles.pickerIcon} />}
              onChange={(value) => {
                if (value) setSelectedMonth(value.startOf('month'));
              }}
              className={styles.monthChip}
              aria-label="Chọn tháng báo cáo"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="productivity-department-filter">
              Phòng ban
            </label>
            <Select<DepartmentFilter>
              id="productivity-department-filter"
              value={departmentFilter}
              onChange={setDepartmentFilter}
              options={[
                { value: 'all', label: 'Phòng ban' },
                { value: 'Project', label: 'Project' },
                { value: 'Creative', label: 'Creative' },
              ]}
              suffixIcon={selectSuffix}
              className={styles.departmentSelect}
              popupMatchSelectWidth={false}
              aria-label="Lọc phòng ban"
            />
          </div>
        </FilterSection>

        <Button
          icon={<DownloadOutlined />}
          onClick={handleExport}
          loading={exporting}
          disabled={rankingQuery.isLoading || rankingQuery.isError}
          className={styles.export}
        >
          Xuất Excel
        </Button>
      </div>

      {dashboardQuery.isError && (
        <Alert
          type="error"
          showIcon
          className={styles.alert}
          message="Không tải được báo cáo năng suất"
          description="Dữ liệu hiện chưa thể đồng bộ. Vui lòng thử lại."
          action={
            <Button size="small" onClick={() => void dashboardQuery.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}

      {dashboardQuery.isLoading ? (
        <div className={styles.loading}>
          <Skeleton active paragraph={{ rows: 4 }} />
          <Skeleton active paragraph={{ rows: 2 }} />
          <div className={styles.loadingCharts}>
            <Skeleton active paragraph={{ rows: 6 }} />
            <Skeleton active paragraph={{ rows: 6 }} />
          </div>
        </div>
      ) : data ? (
        <>
          <div className={styles.metricsSection}>
            <OverallMetricGrid
              data={data}
              showCompanyCapacity={false}
              hideStatGrid
              capacityLayout="report"
              projectCapacityLabel="Phòng Project"
              creativeCapacityLabel="Phòng Creative"
              afterCapacity={<ProductivityQualityCard data={data} />}
              projectMix={[
                mixItem(
                  '% Implement',
                  data.projectMix.implement,
                  'Tỷ lệ task phòng Project có group Implementation trên catalog task score. Công thức: số task Implementation ÷ tổng task Project trong tháng × 100. Task hủy không tính.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} task Implementation`,
                ),
                mixItem(
                  '% Rework',
                  data.projectMix.rework,
                  'Tỷ lệ task phòng Project được quality review và có ít nhất 1 revision trong tháng. Mỗi task lấy review mới nhất. Cùng logic với Revision rate, lọc theo phòng Project.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} task có revision`,
                  'Chưa có quality review',
                ),
              ]}
              creativeMix={[
                mixItem(
                  '% Quality control',
                  data.creativeMix.qualityControl,
                  'Tỷ lệ task phòng Creative có group Quality control trên catalog task score. Công thức: số task Quality control ÷ tổng task Creative trong tháng × 100. Task hủy không tính.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} task Quality control`,
                ),
                mixItem(
                  '% Rework',
                  data.creativeMix.rework,
                  'Tỷ lệ task phòng Creative được quality review và có ít nhất 1 revision trong tháng. Mỗi task lấy review mới nhất. Cùng logic với Revision rate, lọc theo phòng Creative.',
                  (metric) =>
                    `${formatCount.format(metric.matched)}/${formatCount.format(metric.total)} task có revision`,
                  'Chưa có quality review',
                ),
              ]}
            />
            <ProductivityExtraMetrics data={data} />
          </div>
          <ProductivityChartsSection data={data} />
          <ProductivityRankingTable
            rows={rankingRows}
            loading={rankingQuery.isLoading}
            error={rankingQuery.isError}
            onRetry={() => void rankingQuery.refetch()}
            period={period}
            showManagers
            departmentFilter={departmentFilter}
            onDepartmentFilterChange={setDepartmentFilter}
            hideExport
          />
        </>
      ) : null}
    </div>
  );
}
