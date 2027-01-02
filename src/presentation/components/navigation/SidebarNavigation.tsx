import {
  gameplayPath,
  standaloneRoute,
} from '../../features/gameplay/play-route';
import { Clock3, Dices, Eye, House, Layers, Ellipsis } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { MODULES } from '@presentation/routes/module-registry';
import { DisclosureMenu } from '../overlays/DisclosureMenu';

const play = [
  ['Overview', '/', House],
  ['Dice & Checks', '/dice', Dices],
  ['Oracle', '/oracle', Eye],
  ['Random Tables', '/tables', Layers],
  ['History', '/history', Clock3],
] as const;

export function SidebarNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation();
  const more = MODULES.filter(
    (m) => m.status === 'planned' || m.id === 'missions' || m.id === 'settings',
  );
  function link(
    [name, path, Icon]: readonly [string, string, typeof House],
    label = name,
  ) {
    return (
      <NavLink
        key={path}
        end={path !== '/campaigns'}
        to={gameplayPath(
          path,
          standaloneRoute(location.pathname, location.search),
        )}
        title={name}
        aria-label={name}
        className="shell-nav-link"
        onClick={onNavigate}
      >
        <Icon size={18} aria-hidden="true" />
        <span>{label}</span>
      </NavLink>
    );
  }
  const extras = (
    <>
      <strong>Workspace</strong>
      {more
        .filter((m) => m.status === 'available')
        .map((m) => link([m.label, m.path, m.icon]))}
      <strong>Planned · unavailable</strong>
      {more
        .filter((m) => m.status === 'planned')
        .map((m) => link([m.label, m.path, m.icon]))}
    </>
  );
  const campaigns = MODULES.find((m) => m.id === 'campaigns')!;
  return (
    <nav className="shell-navigation" aria-label="Main navigation">
      {play.map((item) => link(item))}
      {link([campaigns.label, campaigns.path, campaigns.icon], 'Campaigns')}
      {onNavigate ? (
        extras
      ) : (
        <DisclosureMenu
          key={location.pathname}
          label="More destinations"
          trigger={<Ellipsis />}
          current={
            location.pathname !== '/settings' &&
            more.some((m) => m.path === location.pathname)
          }
        >
          {extras}
        </DisclosureMenu>
      )}
    </nav>
  );
}
