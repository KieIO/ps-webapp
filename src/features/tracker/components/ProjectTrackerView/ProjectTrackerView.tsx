import { Button, DatePicker, message, Popover, Segmented, Tooltip } from 'antd';
import { CalendarOutlined, DownloadOutlined, InfoCircleOutlined } from '@ant-design/icons';
import controlStyles from '@/shared/ui/ControlChrome/ControlChrome.module.scss';
import classNames from 'classnames';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate, type NavigateFunction } from 'react-router-dom';
import {
  buildProjectDetailPath,
  buildProjectTasksPath,
  buildUserDetailPath,
} from '@/config/constants';
import type { Role } from '@/config/permissions';
import { useRemainingOutput } from '@/features/capacity/hooks/useRemainingOutput';
import type { RemainingOutputDay } from '@/features/capacity/schemas/remainingOutput.schema';
import { PROJECT_NAME_COLUMN_LABEL } from '@/features/projects/constants';
import type { ProjectMilestone } from '@/features/projects/schemas/milestone.schema';
import { canManageProjectMilestones } from '@/features/projects/utils/milestoneAuth';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import { usePermission } from '@/shared/hooks/usePermission';
import { ProjectNameLink } from '@/shared/ui/ProjectNameLink/ProjectNameLink';
import { MilestoneMarkers } from '../MilestoneMarkers/MilestoneMarkers';
import {
  MilestoneQuickModal,
  type MilestoneQuickTarget,
} from '../MilestoneQuickModal/MilestoneQuickModal';
import { SalesQuickModal, type SalesQuickTarget } from '../SalesQuickModal/SalesQuickModal';
import { TrackerPmCmCell } from '../TrackerPmCmCell/TrackerPmCmCell';
import { TrackerSalesCell } from '../TrackerSalesCell/TrackerSalesCell';
import { useTrackerSortBySales } from '../../hooks/useTrackerSortBySales';
import { sortProjectsBySalesName } from '../../utils/sortBySalesName';
import {
  TRACKER_ADMIN_DAY_ZOOM_DEFAULT,
  TRACKER_ADMIN_DAY_ZOOM_OPTIONS,
  TRACKER_ADMIN_DAY_ZOOM_WIDTH,
  TRACKER_BLOCK_HEIGHT,
  TRACKER_DOW_LABELS,
  TRACKER_INITIAL_LOOKBACK_DAYS,
  TRACKER_RANGE_END,
  TRACKER_RANGE_START,
  TRACKER_ROW_HEIGHT,
  TRACKER_BLOCK_LEGEND,
  TRACKER_PROJECT_STATUS_LEGEND,
  TRACKER_TODAY,
  TRACKER_TODAY_LINE_TOP,
  TRACKER_URGENCY_LEGEND,
  TRACKER_URGENCY_STYLES,
  getTrackerCalHeaderHeight,
  type TrackerAdminDayZoom,
} from '../../constants';
import type { TrackerOffDay, TrackerProject } from '../../schemas/tracker.schema';
import type { CalendarDay } from '../../types';
import { parseTrackerTaskBaseLabel } from '../../utils/aggregateAdminBlocks';
import { getBlockTop, layoutProjectBlocks, type LaidOutBlock } from '../../utils/blockLanes';
import { mergeProjectRowLayout } from '../../utils/rowContentHeight';
import {
  buildCalendarDays,
  buildCalendarMonths,
  buildCalendarWeeks,
  getAdminZoomDayWidth,
  getBlockPosition,
  getCalendarWidth,
  getDayIndex,
  getInitialScrollLeft,
  getMonthScrollLeft,
  resolveBarClickDate,
} from '../../utils/calendar';
import { getTrackerCapacityTone } from '../../utils/capacityTone';
import { exportTrackerToCsv } from '../../utils/exportTracker';
import { getTrackerTotalParts } from '../../utils/formatTrackerTotal';
import {
  isProjectTimelineBar,
  withMonthScopedTrackerMetrics,
} from '../../utils/monthScopedTracker';
import {
  formatProjectBarLabel,
  getBarElapsedFillPercent,
  getProjectBarFillPercent,
} from '../../utils/projectBarDisplay';
import { TrackerUrgencyDot } from '../TrackerUrgencyDot/TrackerUrgencyDot';
import styles from './ProjectTrackerView.module.scss';

interface ProjectTrackerViewProps {
  projects: TrackerProject[];
  offDays: TrackerOffDay[];
  /** Page chrome outside the white board card. */
  title?: string;
  subtitle?: string;
}

function TrackerLegendContent() {
  return (
    <div className={styles.legendPopover}>
      <div className={styles.legendPopoverGroup}>
        <p className={styles.legendPopoverTitle}>Độ ưu tiên</p>
        <ul className={styles.legendPopoverList}>
          {TRACKER_URGENCY_LEGEND.map((item) => (
            <li key={item.label} className={styles.legendPopoverItem}>
              <span className={classNames(styles.legendDot, styles[`legendDot_${item.key}`])} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.legendPopoverGroup}>
        <p className={styles.legendPopoverTitle}>Trạng thái project</p>
        <ul className={styles.legendPopoverList}>
          {TRACKER_PROJECT_STATUS_LEGEND.map((item) => (
            <li key={`project-${item.key}`} className={styles.legendPopoverItem}>
              <span className={classNames(styles.legendBar, styles[`legendBar_${item.key}`])} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.legendPopoverGroup}>
        <p className={styles.legendPopoverTitle}>Trạng thái task</p>
        <ul className={styles.legendPopoverList}>
          {TRACKER_BLOCK_LEGEND.map((item) => (
            <li key={`task-${item.key}`} className={styles.legendPopoverItem}>
              <span className={classNames(styles.legendBar, styles[`legendBar_${item.key}`])} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.legendPopoverGroup}>
        <p className={styles.legendPopoverTitle}>Mốc bàn giao</p>
        <ul className={styles.legendPopoverList}>
          <li className={styles.legendPopoverItem}>
            <span className={styles.legendMilestoneDot} />
            Trong timeline · chưa xong
          </li>
          <li className={styles.legendPopoverItem}>
            <span className={styles.legendMilestoneDotOutside} />
            Ngoài timeline · chưa xong
          </li>
          <li className={styles.legendPopoverItem}>
            <span className={styles.legendMilestoneDotCompleted} />
            Đã hoàn thành
          </li>
        </ul>
      </div>
    </div>
  );
}

export function ProjectTrackerView({
  projects,
  offDays,
  title = 'Project Tracker',
  subtitle,
}: ProjectTrackerViewProps) {
  const { can } = usePermission();
  const role = useAppSelector((state) => state.auth.user?.role) as Role | undefined;
  const canManageMilestones = canManageProjectMilestones(role);
  const canViewRemainingOutput = can('VIEW_CAPACITY_FULL');
  const calHeaderHeight = getTrackerCalHeaderHeight(canViewRemainingOutput);
  const mainBodyRef = useRef<HTMLDivElement>(null);
  const prevMonthKeyRef = useRef('');
  const prevDayWidthRef = useRef(0);
  const [selectedMonth, setSelectedMonth] = useState(() => dayjs(TRACKER_TODAY).startOf('month'));
  const [dayZoom, setDayZoom] = useState<TrackerAdminDayZoom>(TRACKER_ADMIN_DAY_ZOOM_DEFAULT);
  const [panelWidth, setPanelWidth] = useState(0);
  const [milestoneTarget, setMilestoneTarget] = useState<MilestoneQuickTarget | null>(null);
  const [salesTarget, setSalesTarget] = useState<SalesQuickTarget | null>(null);
  const { sortBySalesName, setSortBySalesName } = useTrackerSortBySales();
  const [rowLayout, setRowLayout] = useState(() => ({
    visibleRowCount: projects.length,
    canvasHeight: projects.length * TRACKER_ROW_HEIGHT,
  }));
  const sourceProjectsById = useMemo(
    () => new Map(projects.map((project) => [project.id, project])),
    [projects],
  );
  const orderedProjects = useMemo(
    () => (sortBySalesName ? sortProjectsBySalesName(projects) : projects),
    [projects, sortBySalesName],
  );

  const days = useMemo(
    () =>
      buildCalendarDays(
        selectedMonth.startOf('month').format('YYYY-MM-DD'),
        selectedMonth.endOf('month').format('YYYY-MM-DD'),
      ),
    [selectedMonth],
  );
  const monthStart = useMemo(
    () => selectedMonth.startOf('month').format('YYYY-MM-DD'),
    [selectedMonth],
  );
  const monthEnd = useMemo(
    () => selectedMonth.endOf('month').format('YYYY-MM-DD'),
    [selectedMonth],
  );
  const monthScopedProjects = useMemo(
    () =>
      orderedProjects.map((project) =>
        withMonthScopedTrackerMetrics(project, monthStart, monthEnd),
      ),
    [orderedProjects, monthStart, monthEnd],
  );
  const months = useMemo(() => buildCalendarMonths(days), [days]);
  const weeks = useMemo(() => buildCalendarWeeks(days), [days]);
  const dayWidth = useMemo(
    () => getAdminZoomDayWidth(days.length, panelWidth, TRACKER_ADMIN_DAY_ZOOM_WIDTH[dayZoom]),
    [dayZoom, days.length, panelWidth],
  );
  const calendarWidth = useMemo(
    () => getCalendarWidth(days.length, dayWidth),
    [days.length, dayWidth],
  );
  const projectLayouts = useMemo(
    () =>
      monthScopedProjects.map((project) =>
        mergeProjectRowLayout(layoutProjectBlocks(project.blocks, project.name), project),
      ),
    [monthScopedProjects],
  );
  const totalProjectsHeight = useMemo(
    () => projectLayouts.reduce((sum, layout) => sum + layout.rowHeight, 0),
    [projectLayouts],
  );
  const rowOffsets = useMemo(() => {
    const offsets: number[] = [];
    let cumulative = 0;
    for (const layout of projectLayouts) {
      offsets.push(cumulative);
      cumulative += layout.rowHeight;
    }
    return offsets;
  }, [projectLayouts]);
  const emptyRowCount = Math.max(0, rowLayout.visibleRowCount - monthScopedProjects.length);
  const canvasHeight = rowLayout.canvasHeight;
  const weekendDays = useMemo(() => days.filter((day) => day.isWeekend), [days]);
  const offDayMarkers = useMemo(
    () =>
      offDays
        .map((entry) => ({
          ...entry,
          index: getDayIndex(days, entry.date),
        }))
        .filter((entry) => entry.index >= 0),
    [days, offDays],
  );
  const selectedMonthStart = selectedMonth.startOf('month');
  const selectedMonthEnd = selectedMonth.endOf('month');
  const trackerRangeStart = dayjs(TRACKER_RANGE_START).startOf('day');
  const trackerRangeEnd = dayjs(TRACKER_RANGE_END).startOf('day');
  const isOutOfDataRange =
    selectedMonthEnd.isBefore(trackerRangeStart, 'day') ||
    selectedMonthStart.isAfter(trackerRangeEnd, 'day');

  const { data: remainingOutput } = useRemainingOutput(
    { startDate: monthStart, endDate: monthEnd },
    { enabled: canViewRemainingOutput && !isOutOfDataRange },
  );
  const remainingByDate = useMemo(() => {
    const map = new Map<string, RemainingOutputDay>();
    for (const day of remainingOutput?.days ?? []) {
      map.set(day.date, day);
    }
    return map;
  }, [remainingOutput?.days]);
  const remainingAssumptionNote =
    remainingOutput?.assumption.note ??
    'Dòng Còn lại / ngày ước lượng khối lượng còn làm được trong ngày theo Điểm task CM của nhân viên đang active (không dùng Capacity/ngày đầy đủ). Phòng Project: điểm còn lại ÷ 45 = slides (Slides level 3). Phòng Creative: điểm còn lại ÷ 480 = DA (DA level 2).';

  useEffect(() => {
    const boardNode = mainBodyRef.current;
    if (!boardNode) return;

    const measurePanelWidth = () => {
      const leftPane = boardNode.firstElementChild as HTMLElement | null;
      const leftWidth = leftPane?.offsetWidth ?? 0;
      // Visible timeline width = board viewport minus the sticky name column.
      setPanelWidth(Math.max(0, boardNode.clientWidth - leftWidth));
    };

    measurePanelWidth();
    const observer = new ResizeObserver(measurePanelWidth);
    observer.observe(boardNode);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const boardNode = mainBodyRef.current;
    if (!boardNode || dayWidth <= 0) return;

    const monthKey = selectedMonth.format('YYYY-MM');
    const monthChanged = prevMonthKeyRef.current !== monthKey;
    const prevDayWidth = prevDayWidthRef.current;

    prevMonthKeyRef.current = monthKey;
    prevDayWidthRef.current = dayWidth;

    if (monthChanged) {
      if (selectedMonth.isSame(dayjs(TRACKER_TODAY), 'month')) {
        boardNode.scrollLeft = getInitialScrollLeft(
          days,
          TRACKER_TODAY,
          TRACKER_INITIAL_LOOKBACK_DAYS,
          dayWidth,
        );
      } else {
        boardNode.scrollLeft = 0;
      }
      return;
    }

    // Keep the same day anchored when fitted day width changes (resize), instead of
    // resetting to the initial lookback offset.
    if (prevDayWidth > 0 && prevDayWidth !== dayWidth) {
      boardNode.scrollLeft = (boardNode.scrollLeft / prevDayWidth) * dayWidth;
    }
  }, [days, dayWidth, selectedMonth]);

  useEffect(() => {
    const node = mainBodyRef.current;
    if (!node) return;

    const measureVisibleRows = () => {
      const rowsAreaHeight = Math.max(0, node.clientHeight - calHeaderHeight);
      const minCanvasHeight = totalProjectsHeight;
      // Floor (not ceil) so filler rows never overshoot the measured area and
      // push flex ancestors taller (empty-row feedback loop on Tracker).
      const fillRowCount = Math.floor(
        Math.max(0, rowsAreaHeight - minCanvasHeight) / TRACKER_ROW_HEIGHT,
      );
      const visibleRowCount = monthScopedProjects.length + fillRowCount;
      const nextCanvasHeight = minCanvasHeight + fillRowCount * TRACKER_ROW_HEIGHT;

      setRowLayout((previous) => {
        if (
          previous.visibleRowCount === visibleRowCount &&
          previous.canvasHeight === nextCanvasHeight
        ) {
          return previous;
        }
        return {
          visibleRowCount,
          canvasHeight: nextCanvasHeight,
        };
      });
    };

    measureVisibleRows();
    const observer = new ResizeObserver(measureVisibleRows);
    observer.observe(node);

    return () => observer.disconnect();
  }, [calHeaderHeight, monthScopedProjects.length, totalProjectsHeight]);

  const todayIndex = getDayIndex(days, TRACKER_TODAY);

  const handleMonthChange = (nextMonth: Dayjs | null) => {
    if (!nextMonth) return;
    setSelectedMonth(nextMonth.startOf('month'));
  };

  const handleExport = () => {
    exportTrackerToCsv(monthScopedProjects, selectedMonth.format('YYYY-MM'));
    message.success('Export downloaded.');
  };

  return (
    <div
      className={classNames(styles.root, {
        [styles.rootAdminZoom]: dayZoom !== 'fit',
      })}
    >
      <div className={styles.chrome}>
        <div className={styles.chromeTitle}>
          <h1 className={styles.pageTitle}>{title}</h1>
          {subtitle ? <p className={styles.pageSubtitle}>{subtitle}</p> : null}
        </div>

        <div className={styles.controlsActions}>
          <div className={styles.monthPickerWrap}>
            <DatePicker
              picker="month"
              allowClear={false}
              inputReadOnly
              value={selectedMonth}
              onChange={handleMonthChange}
              format={(value) => `Tháng ${value.format('M/YYYY')}`}
              suffixIcon={<CalendarOutlined className={styles.monthPickerIcon} aria-hidden />}
              className={classNames(controlStyles.picker, styles.monthPicker, {
                [styles.monthPickerOutOfRange]: isOutOfDataRange,
              })}
              aria-label="Pick month and year"
            />
            {isOutOfDataRange ? (
              <span className={styles.monthNavHint}>
                Không có dữ liệu tracker cho tháng/năm đã chọn
              </span>
            ) : null}
          </div>

          <Segmented
            value={dayZoom}
            aria-label="Zoom độ rộng ngày"
            className={controlStyles.segmented}
            options={TRACKER_ADMIN_DAY_ZOOM_OPTIONS.map((option) => ({
              label: option.label,
              value: option.value,
            }))}
            onChange={(value) => setDayZoom(value as TrackerAdminDayZoom)}
          />
          {sortBySalesName ? (
            <button
              type="button"
              className={styles.salesSortChip}
              title="Đang sắp xếp theo Sales A→Z — click để tắt"
              aria-pressed
              onClick={() => setSortBySalesName(false)}
            >
              Sort Sales A→Z
            </button>
          ) : null}

          <Popover
            trigger="click"
            placement="bottomRight"
            arrow={false}
            content={<TrackerLegendContent />}
          >
            <Button
              icon={<InfoCircleOutlined />}
              className={controlStyles.button}
              aria-label="Chú thích màu"
            >
              Chú thích
            </Button>
          </Popover>

          <Button
            icon={<DownloadOutlined />}
            className={controlStyles.button}
            onClick={handleExport}
          >
            Xuất Excel
          </Button>
        </div>
      </div>

      <div className={styles.board}>
        <div className={styles.mainBody} ref={mainBodyRef}>
          <div className={styles.leftPanel}>
            <div
              className={styles.leftPanelContent}
              style={{ height: calHeaderHeight + canvasHeight }}
            >
              <div
                className={styles.leftHeader}
                style={{ height: calHeaderHeight, minHeight: calHeaderHeight }}
              >
                <div className={styles.leftHeaderTop}>
                  <div className={styles.leftHeaderName}>{PROJECT_NAME_COLUMN_LABEL}</div>
                  <div className={styles.leftHeaderTeam}>PM/CM</div>
                  <div className={styles.leftHeaderSlides}>Total</div>
                </div>
                {canViewRemainingOutput ? (
                  <div className={styles.capacityRowLabel} title={remainingAssumptionNote}>
                    <span className={styles.capacityRowTitle}>Capacity còn lại · Creative</span>
                    <span className={styles.capacityLegend} aria-hidden>
                      <span className={styles.capacityLegendLead}>slide/ngày</span>
                      <span className={styles.capacityLegendItem}>
                        <i className={classNames(styles.capacityLegendDot, styles.capDotPlenty)} />
                        Còn nhiều
                      </span>
                      <span className={styles.capacityLegendItem}>
                        <i className={classNames(styles.capacityLegendDot, styles.capDotNear)} />
                        Gần kín
                      </span>
                      <span className={styles.capacityLegendItem}>
                        <i className={classNames(styles.capacityLegendDot, styles.capDotOver)} />
                        Quá tải
                      </span>
                    </span>
                  </div>
                ) : null}
                <div className={styles.offRowLabel}>Nghỉ phép</div>
              </div>

              <div className={styles.leftRows} style={{ height: canvasHeight }}>
                {monthScopedProjects.map((project, rowIndex) => {
                  const urgencyStyle = TRACKER_URGENCY_STYLES[project.urgency];
                  const rowHeight = projectLayouts[rowIndex]?.rowHeight ?? TRACKER_ROW_HEIGHT;
                  const totalParts = getTrackerTotalParts(project);

                  return (
                    <div
                      key={project.id}
                      className={styles.projectRow}
                      style={{
                        borderLeftColor: urgencyStyle.border,
                        top: rowOffsets[rowIndex] ?? 0,
                        height: rowHeight,
                      }}
                    >
                      <div className={styles.nameCell}>
                        <TrackerUrgencyDot project={project} />
                        <span className={styles.rowIndex}>
                          {String(rowIndex + 1).padStart(2, '0')}.
                        </span>
                        <div className={styles.nameStack}>
                          <ProjectNameLink
                            name={project.name}
                            projectId={project.id}
                            className={styles.projectNameLink}
                          />
                          <TrackerSalesCell project={project} onOpenSales={setSalesTarget} />
                        </div>
                      </div>
                      <div className={styles.teamCell}>
                        <TrackerPmCmCell pm={project.pm} cm={project.cm} />
                      </div>
                      <div
                        className={classNames(styles.slidesCell, {
                          [styles.slidesUrgent]: project.highlightSlides,
                        })}
                      >
                        <Tooltip title="Tổng qty task loại Slides (không gồm DA, QA, Animation, …)">
                          <span className={styles.slidesActual}>{totalParts.calculated}</span>
                        </Tooltip>
                        {totalParts.planned != null ? (
                          <span className={styles.slidesPlanned} title="Planned slides">
                            /{totalParts.planned}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
                {Array.from({ length: emptyRowCount }, (_, index) => (
                  <EmptyProjectRow
                    key={`empty-row-${index}`}
                    rowIndex={monthScopedProjects.length + index}
                    top={totalProjectsHeight + index * TRACKER_ROW_HEIGHT}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className={styles.calendarPanel}>
            <div className={styles.calendarInner} style={{ width: calendarWidth }}>
              <div
                className={styles.calendarHeader}
                style={{ height: calHeaderHeight, minHeight: calHeaderHeight }}
              >
                {todayIndex >= 0 ? (
                  <div
                    className={styles.todayLine}
                    style={{
                      left: todayIndex * dayWidth + dayWidth / 2,
                      top: TRACKER_TODAY_LINE_TOP,
                      height: calHeaderHeight - TRACKER_TODAY_LINE_TOP,
                    }}
                  />
                ) : null}

                <div className={styles.calendarHeaderTop}>
                  <div className={styles.weekRow}>
                    {weeks.map((week) => (
                      <div
                        key={week.key}
                        className={styles.weekLabel}
                        style={{ width: week.dayCount * dayWidth }}
                        title={`${week.label} · ${week.rangeLabel}`}
                      >
                        <span className={styles.weekInline}>
                          {week.label}
                          <span className={styles.weekDot}>·</span>
                          {week.rangeLabel}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className={styles.dayHeadRow}>
                    {days.map((day) => (
                      <div
                        key={`day-head-${day.key}`}
                        className={classNames(styles.dayHeadCell, {
                          [styles.dayHeadWeekend]: day.isWeekend,
                          [styles.dayHeadToday]: day.isToday,
                        })}
                        style={{ width: dayWidth }}
                      >
                        <span
                          className={classNames(styles.dowText, {
                            [styles.dowTextToday]: day.isToday,
                          })}
                        >
                          {TRACKER_DOW_LABELS[day.dayOfWeek]}
                        </span>
                        {day.isToday ? (
                          <span className={styles.dateTodayMark}>{day.dayOfMonth}</span>
                        ) : (
                          <span className={styles.dateText}>{day.dayOfMonth}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {canViewRemainingOutput ? (
                  <div className={styles.capacityRow} style={{ width: calendarWidth }}>
                    {days.map((day) => {
                      const remaining = remainingByDate.get(day.date);
                      const tone = getTrackerCapacityTone(remaining);
                      return (
                        <div
                          key={`capacity-${day.key}`}
                          className={classNames(styles.capacityDayCell, {
                            [styles.capacityDayWeekend]: day.isWeekend,
                          })}
                          style={{ width: dayWidth }}
                          title={remainingAssumptionNote}
                        >
                          <div
                            className={classNames(
                              styles.capacityChip,
                              styles[`capacityChip_${tone}`],
                            )}
                            title={
                              remaining
                                ? `${remaining.projectRemainingSlides} slide · ${remaining.creativeRemainingDA} DA`
                                : undefined
                            }
                          >
                            {remaining ? (
                              <>
                                <span className={styles.capacitySlides}>
                                  {remaining.projectRemainingSlides}
                                </span>
                                <span className={styles.capacityDa}>
                                  {remaining.creativeRemainingDA}
                                  <span className={styles.capacityUnit}>DA</span>
                                </span>
                              </>
                            ) : (
                              <span className={styles.capacityEmpty}>–</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                <div className={styles.offRow} style={{ width: calendarWidth }}>
                  {offDayMarkers.map((offDay) => {
                    const people =
                      offDay.people.length > 0
                        ? offDay.people
                        : offDay.names.map((name) => ({ id: '', name }));
                    return (
                      <div
                        key={offDay.date}
                        className={styles.offDayCell}
                        style={{ left: offDay.index * dayWidth, width: dayWidth }}
                      >
                        {people.map((person) =>
                          person.id ? (
                            <Link
                              key={person.id}
                              to={buildUserDetailPath(person.id)}
                              className={styles.offNameLink}
                              title={`Open ${person.name}`}
                            >
                              {person.name}
                            </Link>
                          ) : (
                            <span key={person.name} className={styles.offName}>
                              {person.name}
                            </span>
                          ),
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={styles.calendarBody} style={{ height: canvasHeight }}>
                {isOutOfDataRange ? (
                  <div className={styles.emptyTimelineNotice}>Không có dữ liệu</div>
                ) : (
                  <>
                    {todayIndex >= 0 ? (
                      <div
                        className={styles.todayLine}
                        style={{
                          left: todayIndex * dayWidth + dayWidth / 2,
                          top: 0,
                          height: canvasHeight,
                        }}
                      />
                    ) : null}

                    {months.slice(1).map((month) => {
                      const left = getMonthScrollLeft(days, month.key, dayWidth);
                      return (
                        <div
                          key={`divider-${month.key}`}
                          className={styles.monthDivider}
                          style={{ left, height: canvasHeight }}
                        />
                      );
                    })}

                    {monthScopedProjects.map((project, rowIndex) => (
                      <TimelineRow
                        key={project.id}
                        project={project}
                        sourceProject={sourceProjectsById.get(project.id) ?? project}
                        blocks={projectLayouts[rowIndex]?.blocks ?? []}
                        days={days}
                        weekendDays={weekendDays}
                        dayWidth={dayWidth}
                        rowIndex={rowIndex}
                        top={rowOffsets[rowIndex] ?? 0}
                        rowHeight={projectLayouts[rowIndex]?.rowHeight ?? TRACKER_ROW_HEIGHT}
                        canManageMilestones={canManageMilestones}
                        onMilestoneQuickTarget={setMilestoneTarget}
                      />
                    ))}

                    {Array.from({ length: emptyRowCount }, (_, index) => {
                      const rowIndex = monthScopedProjects.length + index;
                      return (
                        <EmptyTimelineRow
                          key={`empty-timeline-${index}`}
                          days={days}
                          weekendDays={weekendDays}
                          dayWidth={dayWidth}
                          rowIndex={rowIndex}
                          top={totalProjectsHeight + index * TRACKER_ROW_HEIGHT}
                        />
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <MilestoneQuickModal target={milestoneTarget} onClose={() => setMilestoneTarget(null)} />
      <SalesQuickModal
        target={salesTarget}
        sortBySalesName={sortBySalesName}
        onSortBySalesNameChange={setSortBySalesName}
        onClose={() => setSalesTarget(null)}
      />
    </div>
  );
}

interface EmptyProjectRowProps {
  rowIndex: number;
  top: number;
}

function EmptyProjectRow({ rowIndex, top }: EmptyProjectRowProps) {
  return (
    <div
      className={classNames(styles.projectRow, styles.projectRowEmpty, {
        [styles.projectRowEven]: rowIndex % 2 === 1,
      })}
      style={{ top, height: TRACKER_ROW_HEIGHT }}
      aria-hidden
    >
      <div className={styles.nameCell} />
      <div className={styles.teamCell} />
      <div className={styles.slidesCell} />
    </div>
  );
}

interface EmptyTimelineRowProps {
  days: CalendarDay[];
  weekendDays: CalendarDay[];
  dayWidth: number;
  rowIndex: number;
  top: number;
}

function EmptyTimelineRow({ days, weekendDays, dayWidth, rowIndex, top }: EmptyTimelineRowProps) {
  return (
    <div
      className={classNames(
        styles.timelineRow,
        rowIndex % 2 === 0 ? styles.timelineRowOdd : styles.timelineRowEven,
      )}
      style={{ top, width: days.length * dayWidth, height: TRACKER_ROW_HEIGHT }}
      aria-hidden
    >
      {weekendDays.map((day) => {
        const index = getDayIndex(days, day.date);
        return (
          <div
            key={`we-empty-${rowIndex}-${day.key}`}
            className={styles.weekendShade}
            style={{ left: index * dayWidth, width: dayWidth }}
          />
        );
      })}
    </div>
  );
}

interface TimelineRowProps {
  project: TrackerProject;
  /** Unscoped project — full milestone list for replace-all. */
  sourceProject: TrackerProject;
  blocks: LaidOutBlock[];
  days: CalendarDay[];
  weekendDays: CalendarDay[];
  dayWidth: number;
  rowIndex: number;
  top: number;
  rowHeight: number;
  canManageMilestones: boolean;
  onMilestoneQuickTarget: (target: MilestoneQuickTarget) => void;
}

function resolveProjectDateRange(project: TrackerProject): { startDate: string; endDate: string } {
  const bar = project.blocks.find((block) => isProjectTimelineBar(block, project.name));
  if (bar) {
    return { startDate: bar.start, endDate: bar.end };
  }
  const milestones = project.milestones ?? [];
  if (milestones.length > 0) {
    const dates = milestones.map((item) => item.deadlineDate).sort();
    return { startDate: dates[0]!, endDate: dates[dates.length - 1]! };
  }
  return { startDate: '', endDate: '' };
}

function TimelineRow({
  project,
  sourceProject,
  blocks,
  days,
  weekendDays,
  dayWidth,
  rowIndex,
  top,
  rowHeight,
  canManageMilestones,
  onMilestoneQuickTarget,
}: TimelineRowProps) {
  const navigate = useNavigate();
  const projectBar = blocks.find((block) => isProjectTimelineBar(block, project.name));
  const dateRange = resolveProjectDateRange(sourceProject);

  const openCreateMilestone = (deadlineDate: string) => {
    if (!canManageMilestones || !dateRange.startDate || !dateRange.endDate) return;
    onMilestoneQuickTarget({
      projectId: sourceProject.id,
      projectName: sourceProject.name,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      milestones: sourceProject.milestones ?? [],
      mode: 'create',
      deadlineDate,
    });
  };

  const openEditMilestone = (milestone: ProjectMilestone) => {
    if (!canManageMilestones || !dateRange.startDate || !dateRange.endDate) return;
    onMilestoneQuickTarget({
      projectId: sourceProject.id,
      projectName: sourceProject.name,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      milestones: sourceProject.milestones ?? [],
      mode: 'edit',
      deadlineDate: milestone.deadlineDate,
      milestoneId: milestone.id,
    });
  };

  return (
    <div
      className={classNames(
        styles.timelineRow,
        rowIndex % 2 === 0 ? styles.timelineRowOdd : styles.timelineRowEven,
      )}
      style={{ top, width: days.length * dayWidth, height: rowHeight }}
    >
      {weekendDays.map((day) => {
        const index = getDayIndex(days, day.date);
        return (
          <div
            key={`we-${project.id}-${day.key}`}
            className={styles.weekendShade}
            style={{ left: index * dayWidth, width: dayWidth }}
          />
        );
      })}

      {blocks.map((block, index) => (
        <TimelineBlock
          key={`${project.id}-${index}`}
          project={project}
          block={block}
          days={days}
          dayWidth={dayWidth}
          navigate={navigate}
          canManageMilestones={canManageMilestones}
          onCreateMilestoneAtDate={openCreateMilestone}
        />
      ))}

      {projectBar ? (
        <MilestoneMarkers
          milestones={sourceProject.milestones ?? []}
          days={days}
          dayWidth={dayWidth}
          projectBarLane={projectBar.lane}
          canManage={canManageMilestones}
          onEditMilestone={openEditMilestone}
        />
      ) : null}
    </div>
  );
}

interface TimelineBlockProps {
  project: TrackerProject;
  block: LaidOutBlock;
  days: CalendarDay[];
  dayWidth: number;
  navigate: NavigateFunction;
  canManageMilestones: boolean;
  onCreateMilestoneAtDate: (deadlineDate: string) => void;
}

function resolveClickedDayOnBar(
  event: MouseEvent<HTMLDivElement>,
  days: CalendarDay[],
  dayWidth: number,
  barStart: string,
  barWidthPx: number,
): string | null {
  const rect = event.currentTarget.getBoundingClientRect();
  const offsetX = Math.max(0, event.clientX - rect.left);
  return resolveBarClickDate(days, barStart, offsetX, dayWidth, barWidthPx);
}

function TimelineBlock({
  project,
  block,
  days,
  dayWidth,
  navigate,
  canManageMilestones,
  onCreateMilestoneAtDate,
}: TimelineBlockProps) {
  const position = getBlockPosition(days, block.start, block.end, dayWidth);
  if (!position) return null;

  const isProjectBar = isProjectTimelineBar(block, project.name);
  /** Managers (PM/CM/Head/Admin): bar click adds a milestone; open detail via project name. */
  const milestoneCreateOnBar = isProjectBar && canManageMilestones;
  const taskName = isProjectBar
    ? undefined
    : parseTrackerTaskBaseLabel(block.label, block.quantity);
  // Shared Bar-Progress chrome; tasks use elapsed fill (no planned slides).
  const fillPercent = isProjectBar
    ? getProjectBarFillPercent(project, block.start, block.end, TRACKER_TODAY)
    : getBarElapsedFillPercent(block.start, block.end, TRACKER_TODAY);
  const displayLabel = isProjectBar ? formatProjectBarLabel(project, fillPercent) : block.label;
  /** Child tasks in Figma are orange (pending palette) unless completed. */
  const barToneClass = isProjectBar
    ? styles[block.type]
    : block.type === 'completed'
      ? styles.completed
      : styles.pending;
  const ariaLabel = milestoneCreateOnBar
    ? `Add milestone on ${project.name}`
    : isProjectBar
      ? `Open project ${project.name}`
      : `View ${taskName ?? block.label} tasks for ${project.name}`;

  const handleOpenDetailOrTasks = (workDate?: string) => {
    if (isProjectBar) {
      navigate(buildProjectDetailPath(project.id));
      return;
    }
    // Do not attach outputMetric here: that KPI filter scopes by project department
    // (Slides·Project vs DA·Creative) and hides Creative tasks like QA / Slides on christmas.
    const day =
      workDate && dayjs(workDate).isValid()
        ? dayjs(workDate).format('YYYY-MM-DD')
        : dayjs(block.start).isValid()
          ? dayjs(block.start).format('YYYY-MM-DD')
          : undefined;
    navigate(
      buildProjectTasksPath({
        projectName: project.name,
        search: taskName,
        workDate: day,
      }),
    );
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (milestoneCreateOnBar) {
      event.preventDefault();
      event.stopPropagation();
      const date = resolveClickedDayOnBar(event, days, dayWidth, block.start, position.width);
      if (date) onCreateMilestoneAtDate(date);
      return;
    }
    const clickedDay = resolveClickedDayOnBar(event, days, dayWidth, block.start, position.width);
    handleOpenDetailOrTasks(clickedDay ?? undefined);
  };

  return (
    <Tooltip
      title={
        milestoneCreateOnBar
          ? `${project.name} · ${displayLabel} · Click để thêm mốc`
          : isProjectBar
            ? `${project.name} · ${displayLabel}`
            : block.label
      }
      mouseEnterDelay={0}
      mouseLeaveDelay={0.04}
      placement="right"
      arrow={false}
      destroyOnHidden
      classNames={{ root: styles.blockTooltip }}
      styles={{
        container: {
          padding: '5px 9px',
          fontSize: 11,
          lineHeight: 1.3,
          fontWeight: 500,
          letterSpacing: '0.01em',
          color: '#0f172a',
          background: 'rgb(255 255 255 / 96%)',
          border: '1px solid #e2e8f0',
          borderRadius: 6,
          boxShadow: '0 2px 10px rgb(15 23 42 / 10%)',
        },
      }}
    >
      <div
        role={milestoneCreateOnBar ? 'button' : 'link'}
        tabIndex={0}
        aria-label={ariaLabel}
        className={classNames(
          styles.block,
          styles.blockClickable,
          styles.blockProject,
          barToneClass,
        )}
        style={{
          left: position.left,
          width: Math.max(position.width, 48),
          top: getBlockTop(block.lane),
          height: TRACKER_BLOCK_HEIGHT,
        }}
        onClick={handleClick}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (milestoneCreateOnBar) {
              // Keyboard: add at bar start day (no pointer position).
              onCreateMilestoneAtDate(block.start);
              return;
            }
            handleOpenDetailOrTasks();
          }
        }}
      >
        <span className={styles.blockLabel}>{displayLabel}</span>
        <span className={styles.blockProjectProgress} aria-hidden>
          <span className={styles.blockProjectProgressFill} style={{ width: `${fillPercent}%` }} />
        </span>
      </div>
    </Tooltip>
  );
}
