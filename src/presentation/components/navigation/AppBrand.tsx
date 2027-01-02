import { Link } from 'react-router-dom';

import { APP_INFO } from '@presentation/app/app-info';

export function AppBrand() {
  return (
    <Link
      to="/welcome"
      className="shell-brand"
      aria-label="Solo Companion home"
    >
      <span className="shell-brand__mark" aria-hidden="true">
        <svg viewBox="0 0 48 46">
          <path
            fill="var(--color-accent)"
            d="M0 36 15 5h30l-4 8H21L10 36zm13 0 10-20h16l-4 8h-7l-2 4h16l-4 8z"
          />
          <path fill="currentColor" d="m39 39-2 4H5l2-4z" />
        </svg>
      </span>

      <span className="shell-brand__text">
        <span className="shell-brand__franchise">{APP_INFO.franchise}</span>

        <span className="shell-brand__name">{APP_INFO.name}</span>
      </span>
    </Link>
  );
}
