import { DownOutlined } from '@ant-design/icons';
import { Select } from 'antd';
import type { ProductivityRankingRow } from '@/features/productivity/schemas/productivityDashboard.schema';
import { RoleInitialsAvatar } from '@/shared/ui/RoleInitialsAvatar/RoleInitialsAvatar';
import {
  RADAR_METRICS,
  computeTeamRadarAverage,
  formatRadarLegendValue,
  rowToRadarValues,
  type RadarAxisValues,
  type RadarMetricKey,
} from '../../utils/radarMetrics';
import styles from './TeamComparisonRadar.module.scss';

interface TeamComparisonRadarProps {
  rows: ProductivityRankingRow[];
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  displayName: (row: ProductivityRankingRow) => string;
}

const selectSuffix = <DownOutlined className={styles.chevron} />;

const TEAM_AVG_LABEL = 'At team avg';

const METRIC_UI: Record<RadarMetricKey, { title: string }> = {
  onTime: { title: 'On-time' },
  outputVsTarget: { title: 'vs Target' },
  capacity: { title: 'Capacity' },
  quality: { title: 'Quality' },
  revisionInv: { title: 'Revision' },
};

const TEAM_RING_CIRC = 2 * Math.PI * 46;
const PERSON_RING_CIRC = 2 * Math.PI * 34;

function ringPercent(key: RadarMetricKey, values: RadarAxisValues): number | null {
  if (key === 'revisionInv') return values.revisionRaw;
  if (key === 'quality') return values.quality;
  return values[key];
}

function formatDelta(person: number | null, team: number | null): string | null {
  if (person == null || team == null) return null;
  const diff = person - team;
  if (Math.abs(diff) < 0.05) return TEAM_AVG_LABEL;
  const formatted = Math.abs(diff).toLocaleString('en-US', { maximumFractionDigits: 1 });
  return `${diff > 0 ? '+' : '−'}${formatted} pts`;
}

function DualRingGauge({
  title,
  personLabel,
  teamLabel,
  personValue,
  teamValue,
  delta,
  empty,
}: {
  title: string;
  personLabel: string;
  teamLabel: string;
  personValue: number | null;
  teamValue: number | null;
  delta: string | null;
  empty: boolean;
}) {
  const teamFill = Math.max(0, Math.min(100, teamValue ?? 0));
  const personFill = Math.max(0, Math.min(100, personValue ?? 0));
  const centerEmpty = empty || personValue == null;

  return (
    <div className={styles.metric}>
      <div className={styles.gaugeWrap} aria-label={`${title}: ${personLabel}`}>
        <svg className={styles.gaugeSvg} viewBox="0 0 112 112" aria-hidden>
          <circle className={styles.track} cx="56" cy="56" r="46" />
          {!empty && teamValue != null ? (
            <circle
              className={styles.teamArc}
              cx="56"
              cy="56"
              r="46"
              strokeDasharray={`${(teamFill / 100) * TEAM_RING_CIRC} ${TEAM_RING_CIRC}`}
            />
          ) : null}
          <circle className={styles.innerTrack} cx="56" cy="56" r="34" />
          {!empty && personValue != null ? (
            <circle
              className={styles.personArc}
              cx="56"
              cy="56"
              r="34"
              strokeDasharray={`${(personFill / 100) * PERSON_RING_CIRC} ${PERSON_RING_CIRC}`}
            />
          ) : null}
        </svg>
        <div className={styles.gaugeCenter}>
          <span className={centerEmpty ? styles.gaugeEmpty : styles.gaugeValue}>{personLabel}</span>
        </div>
      </div>
      <p className={styles.metricTitle}>{title}</p>
      <p className={styles.metricTeam}>{teamLabel}</p>
      {delta ? (
        <span
          className={`${styles.delta} ${
            delta === TEAM_AVG_LABEL
              ? styles.deltaFlat
              : delta.startsWith('+')
                ? styles.deltaUp
                : styles.deltaDown
          }`}
        >
          {delta}
        </span>
      ) : null}
    </div>
  );
}

export function TeamComparisonRadar({
  rows,
  selectedUserId,
  onSelectUser,
  displayName,
}: TeamComparisonRadarProps) {
  const selected = rows.find((row) => row.userId === selectedUserId) ?? rows[0] ?? null;
  const teamAvg = computeTeamRadarAverage(rows);
  const individual = selected ? rowToRadarValues(selected) : null;
  const personName = selected ? displayName(selected) : 'Individual';

  const missingLabels = RADAR_METRICS.filter((metric) => {
    if (!individual) return true;
    const team = ringPercent(metric.key, teamAvg);
    const person = ringPercent(metric.key, individual);
    return team == null || person == null;
  }).map((metric) => METRIC_UI[metric.key].title);

  return (
    <article className={styles.panel}>
      <header className={styles.panelHeader}>
        <div className={styles.panelTitleBlock}>
          <h2 className={styles.panelTitle}>Team vs individual</h2>
          <p className={styles.panelSubtitle}>
            Average of {rows.length} people versus the selected person
          </p>
        </div>
        <Select
          className={styles.select}
          value={selected?.userId}
          onChange={onSelectUser}
          options={rows.map((row) => ({
            value: row.userId,
            label: displayName(row),
          }))}
          placeholder="Select employee"
          showSearch
          optionFilterProp="label"
          suffixIcon={selectSuffix}
          aria-label="Select employee to compare"
          disabled={rows.length === 0}
          popupMatchSelectWidth={false}
          prefix={
            selected ? (
              <RoleInitialsAvatar name={selected.name} role="member" size={20} />
            ) : undefined
          }
        />
      </header>

      {rows.length === 0 || !individual ? (
        <div className={styles.empty}>No data to compare yet</div>
      ) : (
        <>
          <div className={styles.legend} aria-label="Legend">
            <span className={styles.legendItem}>
              <i className={styles.swatchTeam} aria-hidden />
              Team average
            </span>
            <span className={styles.legendItem}>
              <i className={styles.swatchPerson} aria-hidden />
              {personName}
            </span>
          </div>

          <div className={styles.metrics}>
            {RADAR_METRICS.map((metric) => {
              const person = ringPercent(metric.key, individual);
              const team = ringPercent(metric.key, teamAvg);
              const empty = person == null && team == null;
              return (
                <DualRingGauge
                  key={metric.key}
                  title={METRIC_UI[metric.key].title}
                  personLabel={formatRadarLegendValue(metric.key, individual)}
                  teamLabel={
                    team == null
                      ? 'No data yet'
                      : `Team ${formatRadarLegendValue(metric.key, teamAvg)}`
                  }
                  personValue={person}
                  teamValue={team}
                  delta={formatDelta(person, team)}
                  empty={empty}
                />
              );
            })}
          </div>

          {missingLabels.length > 0 ? (
            <div className={styles.inlineMessage} role="status">
              <span className={styles.inlineIcon} aria-hidden>
                i
              </span>
              <p>
                Missing data for {missingLabels.join(' and ')}. Both team and {personName} data are
                needed to compare all 5 metrics.
              </p>
            </div>
          ) : null}
        </>
      )}
    </article>
  );
}
