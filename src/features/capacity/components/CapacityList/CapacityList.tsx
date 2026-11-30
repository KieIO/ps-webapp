import { useMemo, useState } from 'react';
import { Alert, message } from 'antd';
import { useDebounce } from 'use-debounce';
import { getDefaultCapacityFilters } from '../../constants';
import { useCapacityList } from '../../hooks/useCapacityList';
import { computeAverageCapacityPercent } from '../../utils/averageCapacity';
import {
  formatCapacityListPeriodLabel,
  getCapacityListWorkStatusTitle,
  isCapacityListPeriodView,
} from '../../utils/capacityListPeriod';
import type { EmployeeCapacity } from '../../schemas/capacity.schema';
import { hasNoTaskPoints, isCapacityOverloaded } from '../../utils/capacityPersonStats';
import { exportCapacityListToCsv } from '../../utils/exportCapacityList';
import { CapacityFilters } from '../CapacityFilters/CapacityFilters';
import { CapacitySummaryBar } from '../CapacitySummaryBar/CapacitySummaryBar';
import { CapacityTable } from '../CapacityTable/CapacityTable';
import styles from './CapacityList.module.scss';

export function CapacityList() {
  const [filters, setFilters] = useState(getDefaultCapacityFilters);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebounce(search, 300);
  const [exporting, setExporting] = useState(false);
  const { data, isLoading, isError, error } = useCapacityList(filters);
  const periodLabel = formatCapacityListPeriodLabel(filters);
  const isPeriodView = isCapacityListPeriodView(filters);
  const workStatusTitle = getCapacityListWorkStatusTitle(filters, periodLabel);
  const items = data?.items ?? [];

  const searchQuery = debouncedSearch.trim().toLowerCase();
  const visibleItems = useMemo(() => {
    if (!searchQuery) return items;
    return items.filter((item) => item.name.toLowerCase().includes(searchQuery));
  }, [items, searchQuery]);

  const averagePercent = searchQuery
    ? computeAverageCapacityPercent(visibleItems)
    : (data?.averageCapacityPercent ?? computeAverageCapacityPercent(visibleItems));

  const { overloadedCount, topOverloaded, noTaskPointsCount } = useMemo(() => {
    let overloadedCount = 0;
    let noTaskPointsCount = 0;
    let topOverloaded: EmployeeCapacity | null = null;

    for (const item of visibleItems) {
      if (isCapacityOverloaded(item)) {
        overloadedCount += 1;
        if (!topOverloaded || (item.capacityPercent ?? 0) > (topOverloaded.capacityPercent ?? 0)) {
          topOverloaded = item;
        }
        continue;
      }
      if (hasNoTaskPoints(item)) noTaskPointsCount += 1;
    }

    return { overloadedCount, topOverloaded, noTaskPointsCount };
  }, [visibleItems]);

  const handleExport = () => {
    if (visibleItems.length === 0) {
      message.warning('Không có dữ liệu capacity để xuất.');
      return;
    }

    setExporting(true);
    try {
      exportCapacityListToCsv(visibleItems, filters);
      message.success('Đã tải file xuất.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <CapacityFilters
        filters={filters}
        search={search}
        onChange={setFilters}
        onSearchChange={setSearch}
        onExport={handleExport}
        exporting={exporting}
        exportDisabled={isLoading || isError}
      />

      <div className={styles.board}>
        {isError ? (
          <Alert
            type="error"
            showIcon
            className={styles.alert}
            message="Không tải được dữ liệu capacity"
            description={error instanceof Error ? error.message : 'Vui lòng thử lại.'}
          />
        ) : null}

        <CapacitySummaryBar
          averagePercent={averagePercent}
          periodLabel={periodLabel}
          isPeriodView={isPeriodView}
          employeeCount={visibleItems.length}
          overloadedCount={overloadedCount}
          topOverloadedName={topOverloaded?.name ?? null}
          topOverloadedPercent={topOverloaded?.capacityPercent ?? null}
          noTaskPointsCount={noTaskPointsCount}
        />

        <CapacityTable
          items={visibleItems}
          loading={isLoading}
          periodLabel={periodLabel}
          isPeriodView={isPeriodView}
          workStatusTitle={workStatusTitle}
        />
      </div>
    </>
  );
}
