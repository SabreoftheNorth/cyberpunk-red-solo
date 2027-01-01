import { APP_INFO } from '@presentation/app/app-info';

import { StatusIndicator } from '@presentation/components/ui/StatusIndicator';

export function SystemStatusBar() {
  return (
    <footer className="shell-statusbar">
      <div className="shell-statusbar__group">
        <StatusIndicator label="System ready" tone="success" />

        <span className="shell-statusbar__detail">
          Local database initialized
        </span>
      </div>

      <span className="shell-keys">
        Alt + 1–5 &nbsp; / &nbsp; Switch workspace
      </span>
      <div className="shell-statusbar__group">
        <span>v{APP_INFO.version}</span>

        <span className="shell-statusbar__setting">
          {APP_INFO.settingYear}
          {' // '}
          {APP_INFO.setting}
        </span>
      </div>
    </footer>
  );
}
