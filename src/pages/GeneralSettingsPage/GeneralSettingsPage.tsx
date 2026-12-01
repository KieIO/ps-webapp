import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { ROUTES } from '@/config/constants';
import { GeneralSettingsPanel } from '@/features/settings/components/GeneralSettingsPanel/GeneralSettingsPanel';

export default function GeneralSettingsPage() {
  return (
    <div>
      <PageHeader
        title="General settings"
        subtitle="Warning thresholds and shared data for the whole system"
        breadcrumb={[
          { label: 'Pokeslide', path: ROUTES.HOME },
          { label: 'Settings' },
          { label: 'General' },
        ]}
      />
      <GeneralSettingsPanel />
    </div>
  );
}
