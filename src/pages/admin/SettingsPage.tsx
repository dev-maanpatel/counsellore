import { AdminPage } from './components/AdminPage';
import { AdminTeam } from './components/AdminTeam';
import { DataTools } from './components/DataTools';
import { SettingsForm } from './components/SettingsForm';

export function Component() {
  return (
    <AdminPage title="Settings" sub="These apply to the whole website as soon as you save.">
      <SettingsForm />
      <AdminTeam />
      <DataTools />
    </AdminPage>
  );
}
