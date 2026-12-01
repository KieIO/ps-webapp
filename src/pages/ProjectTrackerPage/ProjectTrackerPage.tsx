import { Alert } from 'antd';
import { ProjectTrackerView } from '@/features/tracker/components/ProjectTrackerView/ProjectTrackerView';
import { TRACKER_RANGE_END, TRACKER_RANGE_START } from '@/features/tracker/constants';
import { useTrackerData } from '@/features/tracker/hooks/useTrackerData';
import { formatRangeSubtitle } from '@/features/tracker/utils/calendar';
import { GlobalLoadingSpinner } from '@/shared/ui/GlobalLoadingSpinner/GlobalLoadingSpinner';
import styles from './ProjectTrackerPage.module.scss';

export default function ProjectTrackerPage() {
  const { data, isLoading, isError } = useTrackerData();
  const rangeLabel = formatRangeSubtitle(TRACKER_RANGE_START, TRACKER_RANGE_END);
  const projectCount = data?.projects.length;
  const subtitle =
    projectCount != null ? `${rangeLabel} · ${projectCount} running projects` : rangeLabel;

  if (isLoading && !data) {
    return (
      <div className={styles.page}>
        <div className={styles.chrome}>
          <div className={styles.chromeTitle}>
            <h1 className={styles.pageTitle}>Project Tracker</h1>
            <p className={styles.pageSubtitle}>{rangeLabel}</p>
          </div>
        </div>
        <GlobalLoadingSpinner />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {isError ? (
        <Alert type="error" showIcon message="Unable to load project tracker data" />
      ) : null}
      {data ? (
        <ProjectTrackerView
          projects={data.projects}
          offDays={data.offDays}
          title="Project Tracker"
          subtitle={subtitle}
        />
      ) : null}
    </div>
  );
}
