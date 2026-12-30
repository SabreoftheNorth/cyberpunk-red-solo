import { Link } from 'react-router-dom';

import { APP_INFO } from '@presentation/app/app-info';

export function AppBrand() {
  return (
    <Link to="/" className="shell-brand" aria-label="Solo Companion home">
      <span className="shell-brand__mark" aria-hidden="true">
        SC
      </span>

      <span className="shell-brand__text">
        <span className="shell-brand__franchise">{APP_INFO.franchise}</span>

        <span className="shell-brand__name">{APP_INFO.name}</span>
      </span>
    </Link>
  );
}
