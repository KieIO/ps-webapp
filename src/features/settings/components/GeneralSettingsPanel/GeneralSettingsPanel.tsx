import { useEffect, useState } from 'react';
import { Alert, Button, InputNumber } from 'antd';
import {
  CloudDownloadOutlined,
  CloudUploadOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  MinusOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { env } from '@/config/env';
import { ROLES } from '@/config/permissions';
import { usePermission } from '@/shared/hooks/usePermission';
import {
  useOvertimeSettings,
  useUpdateOvertimeSettings,
} from '@/features/overtime/hooks/useOvertime';
import { useExportDatabase } from '../../hooks/useExportDatabase';
import { useImportDatabase } from '../../hooks/useImportDatabase';
import { useResetDatabase } from '../../hooks/useResetDatabase';
import styles from './GeneralSettingsPanel.module.scss';

const THRESHOLD_MIN = 1;
const THRESHOLD_MAX = 168;

export const GeneralSettingsPanel = () => {
  const { role, can } = usePermission();
  const resetDatabase = useResetDatabase();
  const exportDatabase = useExportDatabase();
  const importDatabase = useImportDatabase();
  const canManageDatabase = role === ROLES.ADMIN && env.enableDatabaseReset;
  const canManageOtSettings =
    role === ROLES.ADMIN ||
    role === ROLES.HEAD ||
    role === ROLES.CREATIVE_HEAD ||
    can('APPROVE_OT');

  const settingsQuery = useOvertimeSettings(canManageOtSettings);
  const updateSettings = useUpdateOvertimeSettings();
  const [threshold, setThreshold] = useState<number | null>(null);

  const savedThreshold = settingsQuery.data?.alertThresholdHoursPerWeek ?? null;
  const isDirty = threshold != null && savedThreshold != null && threshold !== savedThreshold;
  const inputDisabled = settingsQuery.isLoading || updateSettings.isPending;
  const databaseBusy =
    resetDatabase.isPending || exportDatabase.isPending || importDatabase.isPending;

  useEffect(() => {
    if (settingsQuery.data) {
      setThreshold(settingsQuery.data.alertThresholdHoursPerWeek);
    }
  }, [settingsQuery.data]);

  const bumpThreshold = (delta: number) => {
    setThreshold((current) => {
      const base = current ?? savedThreshold ?? THRESHOLD_MIN;
      return Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, base + delta));
    });
  };

  if (!canManageDatabase && !canManageOtSettings) {
    return <p className={styles.emptyState}>No general settings are available for your role.</p>;
  }

  return (
    <div className={styles.root}>
      {canManageOtSettings ? (
        <section className={styles.section}>
          <div className={styles.intro}>
            <h2 className={styles.introTitle}>Overtime alerts</h2>
            <p className={styles.introDesc}>
              Alert when someone&apos;s estimated weekly OT hours exceed the threshold.
            </p>
          </div>

          <div className={styles.card}>
            <div className={styles.field}>
              <p className={styles.fieldLabel}>Hours / week threshold</p>
              <div className={styles.numberField}>
                <InputNumber
                  className={styles.numberInput}
                  min={THRESHOLD_MIN}
                  max={THRESHOLD_MAX}
                  step={1}
                  controls={false}
                  value={threshold}
                  onChange={(value) => setThreshold(typeof value === 'number' ? value : null)}
                  disabled={inputDisabled}
                />
                <div className={styles.steppers}>
                  <button
                    type="button"
                    className={styles.stepperBtn}
                    aria-label="Decrease threshold"
                    disabled={inputDisabled || threshold == null || threshold <= THRESHOLD_MIN}
                    onClick={() => bumpThreshold(-1)}
                  >
                    <MinusOutlined aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={styles.stepperBtn}
                    aria-label="Increase threshold"
                    disabled={inputDisabled || threshold == null || threshold >= THRESHOLD_MAX}
                    onClick={() => bumpThreshold(1)}
                  >
                    <PlusOutlined aria-hidden />
                  </button>
                </div>
              </div>
              <p className={styles.fieldHint}>
                <InfoCircleOutlined className={styles.fieldHintIcon} aria-hidden />
                <span>Applies to all departments. Allowed range is 1–168 hours.</span>
              </p>
            </div>

            {settingsQuery.isError ? (
              <Alert type="error" showIcon message="Could not load OT settings" />
            ) : null}

            <div className={styles.cardActions}>
              <Button
                className={styles.outlineButton}
                disabled={!isDirty || updateSettings.isPending}
                onClick={() => setThreshold(savedThreshold)}
              >
                Cancel
              </Button>
              <Button
                className={styles.primaryButton}
                type="primary"
                loading={updateSettings.isPending}
                disabled={
                  threshold == null ||
                  threshold < THRESHOLD_MIN ||
                  threshold > THRESHOLD_MAX ||
                  !isDirty ||
                  settingsQuery.isLoading
                }
                onClick={() => {
                  if (threshold == null) return;
                  updateSettings.mutate({ alertThresholdHoursPerWeek: threshold });
                }}
              >
                Save changes
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {canManageDatabase ? (
        <>
          <section className={styles.section}>
            <div className={styles.intro}>
              <h2 className={styles.introTitle}>Backup</h2>
              <p className={styles.introDesc}>
                Download a full ZIP backup, or restore one later on a matching app schema.
              </p>
            </div>

            <div className={styles.card}>
              <p className={styles.cardBodyText}>
                Export is safe and does not change live data. Import replaces the current database
                and signs everyone out.
              </p>

              <div className={styles.actionRow}>
                <Button
                  className={styles.primaryButton}
                  type="primary"
                  icon={<CloudDownloadOutlined />}
                  loading={exportDatabase.isPending}
                  disabled={databaseBusy && !exportDatabase.isPending}
                  onClick={() => exportDatabase.mutate()}
                >
                  Export database
                </Button>
                <Button
                  className={styles.importButton}
                  icon={<CloudUploadOutlined />}
                  loading={importDatabase.isPending}
                  disabled={databaseBusy && !importDatabase.isPending}
                  onClick={() => importDatabase.openFilePicker()}
                >
                  Import database
                </Button>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.intro}>
              <h2 className={styles.introTitle}>Demo data</h2>
              <p className={styles.introDesc}>
                Reset data for testing. Everyone will be signed out and this cannot be undone.
              </p>
            </div>

            <div className={styles.card}>
              <p className={styles.cardBodyText}>
                &ldquo;Reset to seed data&rdquo; reloads the full demo dataset. &ldquo;Delete all
                data&rdquo; keeps catalogs and one account per core role.
              </p>

              <div className={styles.actionRow}>
                <Button
                  className={styles.outlineButton}
                  icon={<ReloadOutlined />}
                  loading={resetDatabase.isPending && resetDatabase.variables === 'seed'}
                  disabled={databaseBusy && !resetDatabase.isPending}
                  onClick={() => resetDatabase.confirmAndReset('seed')}
                >
                  Reset to seed data
                </Button>
                <Button
                  className={styles.deleteButton}
                  icon={<DeleteOutlined />}
                  loading={resetDatabase.isPending && resetDatabase.variables === 'empty'}
                  disabled={databaseBusy && !resetDatabase.isPending}
                  onClick={() => resetDatabase.confirmAndReset('empty')}
                >
                  Delete all data
                </Button>
              </div>

              <p className={styles.sectionFooter}>
                After reset, sign in again with a sample account, e.g. admin@pokeslide.com.
              </p>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
};
