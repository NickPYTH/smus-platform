import {
  CalendarOutlined,
  CommentOutlined,
  DashboardOutlined,
  HomeOutlined,
  LogoutOutlined,
  RiseOutlined,
  RocketOutlined,
  TrophyOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Button, Dropdown } from 'antd';
import type { ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useSession } from '@/entities/session';
import { useMeQuery } from '@/entities/user';
import { ResetDemoButton } from '@/features/reset-demo';
import { RoleSwitch } from '@/features/switch-role';
import { useConfigQuery } from '@/shared/api';
import { useIsMobile } from '@/shared/lib';
import { Avatar, Logo } from '@/shared/ui';
import { NotificationBell } from '@/widgets/notification-bell';

type Item = { to: string; label: string; icon: ReactNode; end?: boolean };

const memberNav: Item[] = [
  { to: '/', label: 'Главная', icon: <HomeOutlined />, end: true },
  { to: '/events', label: 'События', icon: <CalendarOutlined /> },
  { to: '/assistant', label: 'Консультант', icon: <CommentOutlined /> },
  { to: '/rating', label: 'Рейтинг', icon: <RiseOutlined /> },
  { to: '/achievements', label: 'Достижения', icon: <TrophyOutlined /> },
  { to: '/next', label: 'Что дальше', icon: <RocketOutlined /> },
];

const organizerNav: Item[] = [
  { to: '/studio', label: 'Показатели', icon: <DashboardOutlined />, end: true },
  { to: '/studio/events', label: 'События', icon: <CalendarOutlined /> },
  { to: '/rating', label: 'Рейтинг', icon: <RiseOutlined /> },
  { to: '/next', label: 'Что дальше', icon: <RocketOutlined /> },
];

const mobileLabels: Record<string, string> = { '/assistant': 'AI', '/': 'Главная' };

export const AppLayout = () => {
  const { data: me } = useMeQuery();
  const { data: config } = useConfigQuery();
  const { signOut } = useSession();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const organizer = me?.role === 'organizer';
  const nav = organizer ? organizerNav : memberNav;

  const links = nav.map((item) => (
    <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
      {item.icon}
      <span>{isMobile ? (mobileLabels[item.to] ?? item.label) : item.label}</span>
    </NavLink>
  ));

  const menu = {
    items: [
      { key: 'profile', icon: <UserOutlined />, label: 'Мой профиль' },
      { key: 'logout', icon: <LogoutOutlined />, label: 'Выйти', danger: true },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === 'profile') navigate('/profile');
      else {
        signOut();
        navigate('/welcome');
      }
    },
  };

  return (
    <div className="shell">
      {!isMobile && (
        <aside className="sidebar">
          <NavLink to={organizer ? '/studio' : '/'} className="sidebar__logo">
            <Logo />
          </NavLink>
          <nav className="sidebar__nav">{links}</nav>
          <div className="sidebar__bottom">
            {config?.demo_mode && (
              <div className="sidebar__demo">
                <small>Роль для показа</small>
                <RoleSwitch block />
              </div>
            )}
            {me && (
              <NavLink to="/profile" className="sidebar__me">
                <Avatar name={me.name} src={me.avatar} size={38} />
                <span>
                  <b>{me.name}</b>
                  <small>{organizer ? 'Организатор' : `${me.points} баллов`}</small>
                </span>
              </NavLink>
            )}
          </div>
        </aside>
      )}

      <div className="shell__main">
        <header className="topbar">
          {isMobile && (
            <NavLink to={organizer ? '/studio' : '/'}>
              <Logo />
            </NavLink>
          )}
          <div className="topbar__right">
            {config?.demo_mode && !isMobile && organizer && <ResetDemoButton />}
            {!organizer && <NotificationBell />}
            {me && (
              <Dropdown menu={menu} trigger={['click']} placement="bottomRight">
                <button type="button" className="topbar__avatar" aria-label="Меню профиля">
                  <Avatar name={me.name} src={me.avatar} size={38} />
                </button>
              </Dropdown>
            )}
          </div>
        </header>
        {isMobile && config?.demo_mode && (
          <div className="mobile-demo">
            <RoleSwitch />
            {organizer && <ResetDemoButton />}
          </div>
        )}
        <main className="content">
          <Outlet />
        </main>
        <footer className="footer">
          <span>
            СМУС · демоверсия · <a href="/terms">Соглашение</a> · <a href="/privacy">Конфиденциальность</a>
          </span>
          <Button type="link" size="small" onClick={() => navigate('/next')}>
            Что дальше
          </Button>
        </footer>
      </div>

      {isMobile && <nav className="tabbar">{links.slice(0, 5)}</nav>}
    </div>
  );
};
