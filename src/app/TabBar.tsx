import { NavLink } from 'react-router-dom';
import { routes } from './routes';
import './app.css';

const tabs = [
  { to: routes.today, label: 'Today' },
  { to: routes.decks, label: 'Decks' },
  { to: routes.social, label: 'Social' },
  { to: routes.settings, label: 'Settings' },
];

export function TabBar() {
  return (
    <nav className="t-tabbar" aria-label="Main">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => `t-tabbar__item${isActive ? ' is-active' : ''}`}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
