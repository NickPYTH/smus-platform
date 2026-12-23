import { Spin } from 'antd';
import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useIsAuthorized } from '@/entities/session';
import { useMeQuery } from '@/entities/user';
import { AchievementsPage } from '@/pages/achievements';
import { AssistantPage } from '@/pages/assistant';
import { EventPage } from '@/pages/event';
import { EventsPage } from '@/pages/events';
import { HomePage } from '@/pages/home';
import { NextPage } from '@/pages/next';
import { NotFoundPage } from '@/pages/not-found';
import { OnboardingPage } from '@/pages/onboarding';
import { ProfilePage } from '@/pages/profile';
import { RatingPage } from '@/pages/rating';
import { StudioPage } from '@/pages/studio';
import { StudioEventPage } from '@/pages/studio-event';
import { StudioEventFormPage } from '@/pages/studio-event-form';
import { StudioEventsPage } from '@/pages/studio-events';
import { UserPage } from '@/pages/user';
import { WelcomePage } from '@/pages/welcome';
import { tokenStorage } from '@/shared/api';
import { ErrorState } from '@/shared/ui';
import { AppLayout } from '@/widgets/app-layout';

const Loading = () => (
  <div className="screen-center">
    <Spin size="large" />
  </div>
);

const RequireAuth = () => {
  const authorized = useIsAuthorized();
  const me = useMeQuery(undefined, { skip: !authorized });

  if (!authorized) return <Navigate to="/welcome" replace />;
  if (me.isLoading) return <Loading />;
  if (!me.data) {
    // Токены остались от сброшенного демо или удалённого аккаунта.
    if ((me.error as { status?: number } | undefined)?.status === 401) {
      tokenStorage.clear();
      return <Navigate to="/welcome" replace />;
    }
    return <ErrorState error={me.error} onRetry={me.refetch} />;
  }
  if (me.data.role === 'member' && !me.data.onboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
};

const RequireOnboarding = () => {
  const authorized = useIsAuthorized();
  const me = useMeQuery(undefined, { skip: !authorized });
  if (!authorized) return <Navigate to="/welcome" replace />;
  if (!me.data) return <Loading />;
  if (me.data.onboarded || me.data.role === 'organizer') return <Navigate to="/" replace />;
  return <OnboardingPage />;
};

const OrganizerOnly = ({ children }: { children: ReactNode }) => {
  const { data: me } = useMeQuery();
  return me?.role === 'organizer' ? children : <Navigate to="/" replace />;
};

const MemberOnly = ({ children }: { children: ReactNode }) => {
  const { data: me } = useMeQuery();
  return me?.role === 'member' ? children : <Navigate to="/studio" replace />;
};

export const router = createBrowserRouter([
  { path: '/welcome', element: <WelcomePage /> },
  { path: '/onboarding', element: <RequireOnboarding /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'events', element: <EventsPage /> },
          { path: 'events/:id', element: <EventPage /> },
          { path: 'rating', element: <RatingPage /> },
          { path: 'achievements', element: <MemberOnly><AchievementsPage /></MemberOnly> },
          { path: 'assistant', element: <MemberOnly><AssistantPage /></MemberOnly> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'users/:id', element: <UserPage /> },
          { path: 'next', element: <NextPage /> },
          { path: 'studio', element: <OrganizerOnly><StudioPage /></OrganizerOnly> },
          { path: 'studio/events', element: <OrganizerOnly><StudioEventsPage /></OrganizerOnly> },
          { path: 'studio/events/new', element: <OrganizerOnly><StudioEventFormPage /></OrganizerOnly> },
          { path: 'studio/events/:id', element: <OrganizerOnly><StudioEventPage /></OrganizerOnly> },
          { path: 'studio/events/:id/edit', element: <OrganizerOnly><StudioEventFormPage /></OrganizerOnly> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
