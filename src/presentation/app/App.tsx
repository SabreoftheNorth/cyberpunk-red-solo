import { HashRouter } from 'react-router-dom';

import { AppRoutes } from '@presentation/routes/AppRoutes';

export function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
