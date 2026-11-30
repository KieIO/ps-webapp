import { DatePicker } from 'antd';
import { CalendarOutlined, DownOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { DATE_FORMAT } from '@/config/constants';
import type { CapacityListPeriodValue } from '../../utils/capacityPeriodFilters';
import styles from './CapacityPeriodFilters.module.scss';

const { RangePicker } = DatePicker;

export interface CapacityPeriodFiltersProps {
  filters: CapacityListPeriodValue;
  onChange: (filters: CapacityListPeriodValue) => void;
  monthPickerId?: string;
  rangePickerId?: string;
  datePickerId?: string;
  /** Figma date chip: “Hôm nay · DD/MM/YYYY” when selected day is today. */
  todayPrefix?: boolean;
  /** Figma month chip: calendar + “Tháng M/YYYY” + chevron. */
  monthChip?: boolean;
}

export function CapacityPeriodFilters({
  filters,
  onChange,
  monthPickerId = 'capacity-month-filter',
  rangePickerId = 'capacity-range-filter',
  datePickerId = 'capacity-date-filter',
  todayPrefix = false,
  monthChip = false,
}: CapacityPeriodFiltersProps) {
  const handleMonthChange = (next: Dayjs | null) => {
    if (!next || filters.mode !== 'month') return;
    onChange({ mode: 'month', year: next.year(), month: next.month() + 1 });
  };

  const handleRangeChange = (values: [Dayjs | null, Dayjs | null] | null) => {
    if (!values?.[0] || !values[1] || filters.mode !== 'range') return;
    onChange({
      mode: 'range',
      startDate: values[0].format('YYYY-MM-DD'),
      endDate: values[1].format('YYYY-MM-DD'),
    });
  };

  const handleDateChange = (next: Dayjs | null) => {
    if (!next || filters.mode !== 'date') return;
    onChange({ mode: 'date', date: next.format('YYYY-MM-DD') });
  };

  const rangeValue: [Dayjs, Dayjs] | null =
    filters.mode === 'range' ? [dayjs(filters.startDate), dayjs(filters.endDate)] : null;

  const dateFormat = todayPrefix
    ? (value: Dayjs) =>
        value.isSame(dayjs(), 'day')
          ? `Hôm nay · ${value.format(DATE_FORMAT)}`
          : value.format(DATE_FORMAT)
    : DATE_FORMAT;

  if (filters.mode === 'date') {
    return (
      <div className={styles.field}>
        <label className={styles.label} htmlFor={datePickerId}>
          Ngày
        </label>
        <DatePicker
          id={datePickerId}
          value={dayjs(filters.date)}
          onChange={handleDateChange}
          allowClear={false}
          format={dateFormat}
          prefix={
            todayPrefix ? <CalendarOutlined className={styles.pickerIcon} aria-hidden /> : undefined
          }
          suffixIcon={todayPrefix ? <DownOutlined className={styles.pickerIcon} /> : undefined}
          className={todayPrefix ? styles.dateChip : styles.datePicker}
        />
      </div>
    );
  }

  if (filters.mode === 'month') {
    return (
      <div className={styles.field}>
        <label className={styles.label} htmlFor={monthPickerId}>
          Tháng
        </label>
        <DatePicker
          id={monthPickerId}
          picker="month"
          value={dayjs()
            .year(filters.year)
            .month(filters.month - 1)}
          onChange={handleMonthChange}
          allowClear={false}
          format="[Tháng] M/YYYY"
          prefix={
            monthChip ? <CalendarOutlined className={styles.pickerIcon} aria-hidden /> : undefined
          }
          suffixIcon={monthChip ? <DownOutlined className={styles.pickerIcon} /> : undefined}
          className={monthChip ? styles.monthChip : styles.monthPicker}
        />
      </div>
    );
  }

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={rangePickerId}>
        Khoảng ngày
      </label>
      <RangePicker
        id={rangePickerId}
        value={rangeValue}
        onChange={handleRangeChange}
        allowClear={false}
        format={DATE_FORMAT}
        className={styles.rangePicker}
      />
    </div>
  );
}
