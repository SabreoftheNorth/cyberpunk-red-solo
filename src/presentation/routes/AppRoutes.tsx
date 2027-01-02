import { lazy, Suspense } from 'react';
import { RosterScreen } from '@presentation/features/campaigns/RosterScreen';
import { HistoryScreen } from '@presentation/features/gameplay/HistoryScreen';
import { Route, Routes } from 'react-router-dom';

import { WorkspaceLayout } from '@presentation/layouts/WorkspaceLayout';

import { OverviewScreen } from '@presentation/features/overview/OverviewScreen';

import { CampaignManagerScreen } from '@presentation/features/campaigns/CampaignManagerScreen';

import { SettingsScreen } from '@presentation/features/system/SettingsScreen';

import { PlannedModuleScreen } from '@presentation/features/system/PlannedModuleScreen';

import { NotFoundScreen } from '@presentation/features/system/NotFoundScreen';

import { DesignSystemShowcase } from '@presentation/features/design-system/DesignSystemShowcase';

import { MODULES } from './module-registry';

import { GameplayScreen } from '@presentation/features/gameplay/GameplayScreen';
import {
  OracleWorkspace,
  TableWorkspace,
} from '@presentation/features/gameplay/TableWorkspace';
const Builder = lazy(() => import('../features/builder/Builder'));
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<WorkspaceLayout />}>
        <Route
          path="/builder"
          element={
            <Suspense fallback={<p role="status">Opening Mission Builder…</p>}>
              <Builder />
            </Suspense>
          }
        />
        <Route index element={<OverviewScreen />} />
        <Route path="/welcome" element={<OverviewScreen welcome />} />
        <Route path="/missions" element={<RosterScreen />} />

        <Route
          path="/campaigns/:campaignId/:section"
          element={<RosterScreen />}
        />
        <Route path="/campaigns" element={<CampaignManagerScreen />} />

        <Route path="/settings" element={<SettingsScreen />} />
        <Route
          path="/dice"
          element={<GameplayScreen key="dice" oracle={false} />}
        />
        <Route path="/history" element={<HistoryScreen />} />
        <Route path="/oracle" element={<OracleWorkspace />} />

        <Route path="/tables" element={<TableWorkspace />} />
        {MODULES.filter((module) => module.status === 'planned').map(
          (module) => (
            <Route
              key={module.id}
              path={module.path}
              element={<PlannedModuleScreen module={module} />}
            />
          ),
        )}

        {import.meta.env.DEV && (
          <Route path="/design-system" element={<DesignSystemShowcase />} />
        )}

        <Route path="*" element={<NotFoundScreen />} />
      </Route>
    </Routes>
  );
}
