import { ArrowRightOutlined, CommentOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { Link, Navigate } from 'react-router-dom';
import { useAchievementsQuery, Medal } from '@/entities/achievement';
import { EventCard, useEventsQuery } from '@/entities/event';
import { LevelCard } from '@/entities/rating';
import { useMeQuery } from '@/entities/user';
import { RegisterButton } from '@/features/register-for-event';
import { useNewsQuery } from '@/shared/api';
import { daysUntil, formatDay } from '@/shared/lib';
import { CardsSkeleton, EmptyState, ErrorState, PageHeader } from '@/shared/ui';

export const HomePage = () => {
  const { data: me } = useMeQuery();
  const events = useEventsQuery({ period: 'upcoming' });
  const { data: achievements } = useAchievementsQuery();
  const { data: news } = useNewsQuery();

  if (me?.role === 'organizer') return <Navigate to="/studio" replace />;

  const upcoming = events.data ?? [];
  const mine = upcoming.filter((event) => event.my_status === 'going' || event.my_status === 'waitlist');
  const interests = new Set(me?.interests.map((category) => category.slug));
  const picks = upcoming
    .filter((event) => !event.my_status)
    .sort((a, b) => Number(interests.has(b.category.slug)) - Number(interests.has(a.category.slug)))
    .slice(0, 3);
  // Сначала достижения, где уже есть прогресс, затем самые доступные.
  const nearest = achievements
    ?.filter((item) => !item.earned_at)
    .sort(
      (a, b) =>
        Number(b.progress > 0) - Number(a.progress > 0) ||
        b.progress / b.threshold - a.progress / a.threshold ||
        a.threshold - b.threshold,
    )[0];
  const earned = achievements?.filter((item) => item.earned_at).length ?? 0;

  return (
    <>
      <PageHeader
        title={`Привет, ${me?.name.split(' ')[0] ?? ''}!`}
        text={me?.branch ? `${me.branch.name}, ${me.branch.city}` : 'Выберите филиал в профиле'}
      />

      <div className="home-grid">
        <div className="home-grid__main">
          {mine.length > 0 && (
            <section className="next-event">
              <small>Ближайшее, куда вы идёте · {daysUntil(mine[0].starts_at)}</small>
              <h2>
                <Link to={`/events/${mine[0].id}`}>{mine[0].title}</Link>
              </h2>
              <p>
                {formatDay(mine[0].starts_at)}, {mine[0].location}
              </p>
              {mine.length > 1 && <Link to="/events?tab=mine">Ещё {mine.length - 1} в ваших записях</Link>}
            </section>
          )}

          <div className="section-head">
            <h2>{interests.size ? 'Подобрали для вас' : 'Ближайшие события'}</h2>
            <Link to="/events">
              Вся афиша <ArrowRightOutlined />
            </Link>
          </div>
          {events.isLoading ? (
            <CardsSkeleton />
          ) : events.error ? (
            <ErrorState error={events.error} onRetry={events.refetch} />
          ) : picks.length ? (
            <div className="event-grid">
              {picks.map((event) => (
                <EventCard key={event.id} event={event} action={<RegisterButton event={event} />} />
              ))}
            </div>
          ) : (
            <EmptyState title="Вы записаны на всё ближайшее" text="Новые события появятся в афише." />
          )}

          <Link to="/assistant" className="ask-banner">
            <span className="ask-banner__icon">
              <CommentOutlined />
            </span>
            <span>
              <b>Не знаете, куда пойти?</b>
              <small>Спросите консультанта: «Что посоветуешь на выходных?»</small>
            </span>
            <ArrowRightOutlined />
          </Link>
        </div>

        <aside className="home-grid__side">
          {me && (
            <LevelCard points={me.points} level={me.level}>
              <Link to="/rating" className="level-card__link">
                Посмотреть рейтинг <ArrowRightOutlined />
              </Link>
            </LevelCard>
          )}

          {nearest && (
            <section className="panel">
              <div className="panel__head">
                <h2>Ближайшее достижение</h2>
                <Link to="/achievements">
                  {earned} из {achievements?.length}
                </Link>
              </div>
              <div className="nearest">
                <Medal icon={nearest.icon} tier={nearest.tier} locked size={64} />
                <div>
                  <b>{nearest.title}</b>
                  <small>{nearest.description}</small>
                  <div className="nearest__bar">
                    <i style={{ width: `${(nearest.progress / nearest.threshold) * 100}%` }} />
                  </div>
                  <small>
                    {nearest.progress} из {nearest.threshold} · +{nearest.bonus} баллов
                  </small>
                </div>
              </div>
            </section>
          )}

          {news && news.length > 0 && (
            <section className="panel">
              <div className="panel__head">
                <h2>Новости СМУС</h2>
              </div>
              <ul className="news">
                {news.map((item) => (
                  <li key={item.id}>
                    <small>{formatDay(item.published_at)}</small>
                    <b>{item.title}</b>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Button block href="/events">
            Открыть календарь
          </Button>
        </aside>
      </div>
    </>
  );
};
