import { useMemo, useState } from 'react';
import { DownOutlined, DownloadOutlined } from '@ant-design/icons';
import { Alert, Button, Select, Skeleton, Table, Tooltip, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import type { ProductivityRankingRow } from '../../schemas/productivityDashboard.schema';
import { exportProductivityRankingToCsv } from '../../utils/exportProductivityRanking';
import { formatCapacityPercent } from '../../utils/formatCapacityPercent';
import styles from './ProductivityRankingTable.module.scss';

export type DepartmentFilter = 'all' | 'Project' | 'Creative';

interface ProductivityRankingTableProps {
  rows: ProductivityRankingRow[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** Head/Admin view: show primary PM/CM derived from period work. */
  showManagers?: boolean;
  /** Used in exported CSV filename (`YYYY-MM`). */
  period?: { year: number; month: number };
  /** Team report: show avg capacity / overload in subtitle and flag overload rows. */
  teamSummary?: {
    avgCapacity: number | null;
    overloadedCount: number;
    overloadThreshold?: number;
  };
  /** Controlled department filter (Figma page control bar). */
  departmentFilter?: DepartmentFilter;
  onDepartmentFilterChange?: (value: DepartmentFilter) => void;
  /** Hide export when the page-level Export Excel control owns it. */
  hideExport?: boolean;
}

const DEFAULT_OVERLOAD_THRESHOLD = 90;

const formatNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const selectSuffix = <DownOutlined className={styles.chevron} />;

function trimName(value: string | null | undefined): string {
  return value?.trim() ?? '';
}

/** Sort/filter key: PM first, then CM — matches display order. */
function managerSortKey(row: ProductivityRankingRow): string {
  const pm = trimName(row.pmName);
  const cm = trimName(row.cmName);
  return (pm || cm).toLocaleLowerCase('vi');
}

function ManagerCell({ row }: { row: ProductivityRankingRow }) {
  const pm = trimName(row.pmName);
  const cm = trimName(row.cmName);
  const isCreative = row.displayDepartment === 'Creative';

  if (!isCreative) {
    if (!pm) return <span className={styles.muted}>—</span>;
    return (
      <Tooltip title={`PM: ${pm}`}>
        <div className={styles.managerCell}>
          <span className={styles.managerLine}>
            <span className={styles.managerRole}>PM</span>
            <RoleInitialsAvatar name={pm} role="member" size={20} />
            <span className={styles.managerName}>{pm}</span>
          </span>
        </div>
      </Tooltip>
    );
  }

  if (!pm && !cm) {
    return <span className={styles.muted}>—</span>;
  }

  const tooltip = [pm ? `PM: ${pm}` : null, cm ? `CM: ${cm}` : 'CM: unassigned']
    .filter(Boolean)
    .join(' · ');

  return (
    <Tooltip title={tooltip || undefined}>
      <div className={styles.managerCell}>
        {pm ? (
          <span className={styles.managerLine}>
            <span className={styles.managerRole}>PM</span>
            <RoleInitialsAvatar name={pm} role="member" size={20} />
            <span className={styles.managerName}>{pm}</span>
          </span>
        ) : null}
        <span className={pm ? styles.managerSecondary : styles.managerLine}>
          <span className={styles.managerRole}>CM</span>
          {cm ? (
            <>
              <RoleInitialsAvatar name={cm} role="member" size={20} />
              <span className={styles.managerName}>{cm}</span>
            </>
          ) : (
            <span className={styles.muted}>—</span>
          )}
        </span>
      </div>
    </Tooltip>
  );
}

function CapacityCell({ value, overloaded }: { value: number; overloaded: boolean }) {
  const width = Math.min(Math.max(value, 0), 100);
  return (
    <span className={`${styles.capacityCell} ${overloaded ? styles.capacityOverload : ''}`}>
      <span className={styles.capacityTrack} aria-hidden>
        <span className={styles.capacityFill} style={{ width: `${width}%` }} />
      </span>
      <span className={styles.capacityValue}>{formatCapacityPercent(value)}</span>
      {overloaded ? <span className={styles.overloadBadge}>Overload</span> : null}
    </span>
  );
}

function TrendCell({
  trend,
  delta,
}: {
  trend: ProductivityRankingRow['trend'];
  delta: number | null;
}) {
  const label = trend === 'up' ? 'Up' : trend === 'down' ? 'Down' : 'Flat';
  const Icon = trend === 'up' ? ArrowUp : trend === 'down' ? ArrowDown : Minus;
  const tone =
    trend === 'up' ? styles.trendUp : trend === 'down' ? styles.trendDown : styles.trendFlat;
  const title =
    delta == null
      ? 'Not enough prior-month data'
      : `Capacity ${delta > 0 ? '+' : ''}${delta.toLocaleString('en-US', { maximumFractionDigits: 1 })}% vs prior month`;

  return (
    <Tooltip title={title}>
      <span className={`${styles.trendPill} ${tone}`} aria-label={title}>
        <Icon size={14} strokeWidth={2.25} aria-hidden />
        {label}
      </span>
    </Tooltip>
  );
}

export function ProductivityRankingTable({
  rows,
  loading = false,
  error = false,
  onRetry,
  showManagers = false,
  period,
  teamSummary,
  departmentFilter: controlledFilter,
  onDepartmentFilterChange,
  hideExport = false,
}: ProductivityRankingTableProps) {
  const [internalFilter, setInternalFilter] = useState<DepartmentFilter>('all');
  const [exporting, setExporting] = useState(false);
  const overloadThreshold = teamSummary?.overloadThreshold ?? DEFAULT_OVERLOAD_THRESHOLD;
  const departmentFilter = controlledFilter ?? internalFilter;
  const setDepartmentFilter = onDepartmentFilterChange ?? setInternalFilter;

  const filteredRows = useMemo(() => {
    if (departmentFilter === 'all') return rows;
    return rows.filter((row) => row.displayDepartment === departmentFilter);
  }, [departmentFilter, rows]);

  const handleExport = () => {
    if (filteredRows.length === 0) {
      message.warning('No staff data to export.');
      return;
    }

    setExporting(true);
    try {
      exportProductivityRankingToCsv(filteredRows, period);
      message.success('Export downloaded.');
    } finally {
      setExporting(false);
    }
  };

  const managerFilters = useMemo(() => {
    if (!showManagers) return [];
    const seen = new Map<string, string>();
    for (const row of rows) {
      const names = [trimName(row.pmName)];
      if (row.displayDepartment === 'Creative') {
        names.push(trimName(row.cmName));
      }
      for (const name of names) {
        if (!name) continue;
        const key = name.toLocaleLowerCase('vi');
        if (!seen.has(key)) seen.set(key, name);
      }
    }
    return [...seen.values()]
      .sort((a, b) => a.localeCompare(b, 'vi'))
      .map((name) => ({ text: name, value: name }));
  }, [rows, showManagers]);

  /** Figma People section: title + filter only (no subtitle). Keep subtitle for team view. */
  const subtitle = teamSummary
    ? teamSummary.avgCapacity == null
      ? `${rows.length} people on the team`
      : teamSummary.overloadedCount === 0
        ? `Team avg ${formatCapacityPercent(teamSummary.avgCapacity)} · no overload`
        : `Team avg ${formatCapacityPercent(teamSummary.avgCapacity)} · ${teamSummary.overloadedCount} overloaded`
    : null;

  const columns = useMemo<ColumnsType<ProductivityRankingRow>>(() => {
    const cols: ColumnsType<ProductivityRankingRow> = [
      {
        title: 'Employee',
        dataIndex: 'name',
        key: 'name',
        fixed: 'left',
        width: 200,
        sorter: (a, b) => a.name.localeCompare(b.name),
        render: (name: string, row) => (
          <div className={styles.personCell}>
            <RoleInitialsAvatar name={name} role="member" size={32} />
            <span className={styles.personMeta}>
              <span className={styles.nameCell}>{name}</span>
              {row.displayDepartment ? (
                <span className={styles.departmentCell}>{row.displayDepartment}</span>
              ) : null}
            </span>
          </div>
        ),
      },
    ];

    if (showManagers) {
      cols.push({
        title: 'PM / CM',
        key: 'managers',
        width: 180,
        sorter: (a, b) => managerSortKey(a).localeCompare(managerSortKey(b), 'vi'),
        filters: managerFilters.length > 0 ? managerFilters : undefined,
        filterSearch: managerFilters.length > 8,
        onFilter: (value, record) => {
          const target = String(value).toLocaleLowerCase('vi');
          if (trimName(record.pmName).toLocaleLowerCase('vi') === target) return true;
          return (
            record.displayDepartment === 'Creative' &&
            trimName(record.cmName).toLocaleLowerCase('vi') === target
          );
        },
        render: (_, row) => <ManagerCell row={row} />,
      });
    }

    cols.push(
      {
        title: 'Capacity',
        dataIndex: 'capacityPercent',
        key: 'capacityPercent',
        width: teamSummary ? 160 : 140,
        defaultSortOrder: 'descend',
        sorter: (a, b) => (a.capacityPercent ?? -1) - (b.capacityPercent ?? -1),
        render: (value: number | null) => {
          if (value == null) return <span className={styles.muted}>—</span>;
          const overloaded = teamSummary != null && value > overloadThreshold;
          return <CapacityCell value={value} overloaded={overloaded} />;
        },
      },
      {
        title: 'Output',
        key: 'output',
        width: 110,
        sorter: (a, b) => a.outputValue - b.outputValue,
        render: (_, row) => (
          <span>
            {formatNumber.format(row.outputValue)} {row.outputUnit}
          </span>
        ),
      },
      {
        title: 'vs Target',
        key: 'vsTarget',
        width: 110,
        sorter: (a, b) => (a.vsTarget.percent ?? -1) - (b.vsTarget.percent ?? -1),
        render: (_, row) => {
          if (!row.vsTarget.available || row.vsTarget.percent == null) {
            return (
              <Tooltip title={row.vsTarget.message}>
                <span className={styles.muted}>{row.vsTarget.label}</span>
              </Tooltip>
            );
          }
          return (
            <Tooltip title={row.vsTarget.message}>
              <span className={styles.metricValue}>{row.vsTarget.label}</span>
            </Tooltip>
          );
        },
      },
      {
        title: 'On-time',
        dataIndex: 'onTimePercent',
        key: 'onTimePercent',
        width: 100,
        sorter: (a, b) => (a.onTimePercent ?? -1) - (b.onTimePercent ?? -1),
        render: (value: number | null, row) =>
          value == null ? (
            <span className={styles.muted}>—</span>
          ) : (
            <Tooltip title={`${row.onTimeOnTime}/${row.onTimeFinished} tasks on time`}>
              <span className={styles.metricValue}>{Math.round(value)}%</span>
            </Tooltip>
          ),
      },
      {
        title: 'Revision',
        dataIndex: 'revisionPercent',
        key: 'revisionPercent',
        width: 100,
        sorter: (a, b) => (a.revisionPercent ?? -1) - (b.revisionPercent ?? -1),
        render: (value: number | null, row) =>
          row.revisionReviewed === 0 ? (
            <span className={styles.muted}>—</span>
          ) : (
            <Tooltip title={`${row.revisionRevised}/${row.revisionReviewed} tasks with revision`}>
              <span>{value == null ? '—' : `${Math.round(value)}%`}</span>
            </Tooltip>
          ),
      },
      {
        title: 'Quality',
        dataIndex: 'qualityScore',
        key: 'qualityScore',
        width: 110,
        sorter: (a, b) => (a.qualityScore ?? -1) - (b.qualityScore ?? -1),
        render: (value: number | null, row) =>
          value == null ? (
            <span className={styles.muted}>—</span>
          ) : (
            <Tooltip title={`Average from ${row.qualityReviewed} reviews`}>
              <span className={styles.metricValue}>{formatNumber.format(value)}/100</span>
            </Tooltip>
          ),
      },
      {
        title: 'OT hours',
        dataIndex: 'overtimeHours',
        key: 'overtimeHours',
        width: 100,
        sorter: (a, b) => a.overtimeHours - b.overtimeHours,
        render: (value: number) =>
          value > 0 ? `${formatNumber.format(value)}h` : <span className={styles.muted}>—</span>,
      },
      {
        title: 'Trend',
        dataIndex: 'trend',
        key: 'trend',
        width: 130,
        align: 'left',
        render: (trend: ProductivityRankingRow['trend'], row) => (
          <TrendCell trend={trend} delta={row.capacityDelta} />
        ),
      },
    );

    return cols;
  }, [managerFilters, overloadThreshold, showManagers, teamSummary]);

  return (
    <section className={styles.panel} aria-label="Staff by capacity">
      <header className={styles.panelHeader}>
        <div className={styles.panelTitleBlock}>
          <h2 className={styles.panelTitle}>Staff by capacity</h2>
          {subtitle ? <p className={styles.panelSubtitle}>{subtitle}</p> : null}
        </div>
        <div className={styles.actions}>
          <Select<DepartmentFilter>
            value={departmentFilter}
            onChange={setDepartmentFilter}
            options={[
              { value: 'all', label: 'All departments' },
              { value: 'Project', label: 'Project' },
              { value: 'Creative', label: 'Creative' },
            ]}
            suffixIcon={selectSuffix}
            className={styles.filter}
            popupMatchSelectWidth={false}
            aria-label="Filter by department"
          />
          {!hideExport ? (
            <Button
              icon={<DownloadOutlined />}
              onClick={handleExport}
              loading={exporting}
              disabled={loading || error}
              className={styles.export}
            >
              Export Excel
            </Button>
          ) : null}
        </div>
      </header>

      {error ? (
        <Alert
          type="error"
          showIcon
          message="Could not load ranking table"
          action={
            onRetry ? (
              <Button size="small" onClick={onRetry}>
                Retry
              </Button>
            ) : undefined
          }
        />
      ) : loading ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : (
        <Table
          className={styles.table}
          rowKey="userId"
          columns={columns}
          dataSource={filteredRows}
          pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
          scroll={{ x: showManagers ? 1300 : 1140 }}
          size="middle"
          locale={{ emptyText: 'No staff data for this period' }}
        />
      )}
    </section>
  );
}
