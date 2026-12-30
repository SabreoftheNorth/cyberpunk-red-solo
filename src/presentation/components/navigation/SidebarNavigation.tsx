import { NavLink } from 'react-router-dom';

import {
  NAVIGATION_GROUPS,
  getModulesByGroup,
} from '@presentation/routes/module-registry';

import { classNames } from '@presentation/utils/class-names';

export interface SidebarNavigationProps {
  readonly onNavigate?: () => void;
}

export function SidebarNavigation({ onNavigate }: SidebarNavigationProps) {
  return (
    <nav className="shell-navigation" aria-label="Main navigation">
      {NAVIGATION_GROUPS.map((group) => (
        <section
          key={group.id}
          className="shell-navigation__group"
          aria-label={group.label}
        >
          <p className="shell-navigation__heading">{group.label}</p>

          <ul className="shell-navigation__list">
            {getModulesByGroup(group.id).map((module) => {
              const Icon = module.icon;

              return (
                <li key={module.id}>
                  <NavLink
                    to={module.path}
                    end
                    aria-label={module.label}
                    title={module.label}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      classNames(
                        'shell-nav-link',
                        isActive && 'shell-nav-link--active',
                      )
                    }
                  >
                    <Icon size={18} aria-hidden="true" />

                    <span className="shell-nav-link__label">
                      {module.label}
                    </span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}
