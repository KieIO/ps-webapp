import type { EmployeeCapacity } from '../schemas/capacity.schema';

export function isCapacityOverloaded(item: EmployeeCapacity): boolean {
  return (
    item.workStatus === 'working' && item.capacityPercent != null && item.capacityPercent > 100
  );
}

export function hasNoTaskPoints(item: EmployeeCapacity): boolean {
  return (
    item.workStatus === 'working' &&
    !isCapacityOverloaded(item) &&
    (item.capacityPercent == null || item.capacityPercent === 0)
  );
}

export function formatCapacityPercent(percent: number): string {
  return `${percent.toLocaleString('vi-VN', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  })}%`;
}
