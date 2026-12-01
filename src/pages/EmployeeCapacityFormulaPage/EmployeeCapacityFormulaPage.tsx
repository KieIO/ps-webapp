import { useCallback, useState } from 'react';
import { Button, message } from 'antd';
import { InfoCircleFilled, RedoOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { ROUTES } from '@/config/constants';
import { openConfirmModal } from '@/shared/ui/ConfirmModal/confirmModal';
import {
  JobTitleList,
  type CapacityDraftMap,
} from '@/features/titles/components/JobTitleList/JobTitleList';
import styles from './EmployeeCapacityFormulaPage.module.scss';

export default function EmployeeCapacityFormulaPage() {
  const [drafts, setDrafts] = useState<CapacityDraftMap>({});
  const [saving, setSaving] = useState(false);
  const [saveToken, setSaveToken] = useState(0);
  const [restoreToken, setRestoreToken] = useState(0);
  const dirtyCount = Object.keys(drafts).length;

  const handleDraftsChange = useCallback((next: CapacityDraftMap) => {
    setDrafts(next);
  }, []);

  const handleSave = () => {
    if (dirtyCount === 0 || saving) return;
    setSaving(true);
    setSaveToken((token) => token + 1);
  };

  const handleSaveSettled = useCallback((ok: boolean) => {
    setSaving(false);
    if (ok) {
      message.success('Changes saved');
      return;
    }
    message.error('Could not save all changes');
  }, []);

  const handleRestoreDefaults = () => {
    openConfirmModal({
      title: 'Restore default capacity values?',
      content:
        'This discards unsaved edits on this page. In mock mode it also re-applies seeded Capacity/day and CM/QL ratio values for the currently loaded rows.',
      okText: 'Restore defaults',
      cancelText: 'Cancel',
      onOk: () => {
        setDrafts({});
        setRestoreToken((token) => token + 1);
      },
    });
  };

  return (
    <div>
      <PageHeader
        title="Employee capacity formula"
        subtitle="Daily capacity by level, used for workload and capacity forecasting."
        breadcrumb={[
          { label: 'Settings', path: ROUTES.SETTINGS_GENERAL },
          { label: 'Capacity formula' },
        ]}
        actions={
          <>
            <Button
              icon={<RedoOutlined />}
              className={styles.secondaryButton}
              onClick={handleRestoreDefaults}
            >
              Restore defaults
            </Button>
            <Button
              type="primary"
              className={styles.createButton}
              disabled={dirtyCount === 0 || saving}
              loading={saving}
              onClick={handleSave}
            >
              Save changes
            </Button>
          </>
        }
      />

      <JobTitleList
        showCapacityColumns
        editableCapacity
        catalogLayout
        capacityFormulaLayout
        drafts={drafts}
        onDraftsChange={handleDraftsChange}
        saveRequestToken={saveToken}
        onSaveSettled={handleSaveSettled}
        restoreRequestToken={restoreToken}
        banner={
          <div className={styles.hint} role="note">
            <InfoCircleFilled className={styles.hintIcon} aria-hidden />
            <div className={styles.hintBody}>
              <p className={styles.hintTitle}>Điểm task CM = Capacity / ngày × Tỷ lệ CM/QL</p>
              <p className={styles.hintText}>
                Click a number cell to edit. New values apply to the next capacity period after you
                save.
              </p>
            </div>
          </div>
        }
      />
    </div>
  );
}
