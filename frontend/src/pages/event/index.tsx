import {
  CalendarOutlined,
  EnvironmentOutlined,
  LeftOutlined,
  StarFilled,
  TeamOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import { Button, Rate, Skeleton } from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CategoryTag, seatsText, statusLabels, useEventQuery, useReviewsQuery } from '@/entities/event';
import { UserLine, useMeQuery } from '@/entities/user';
import { DeleteEventButton } from '@/features/manage-event';
import { RegisterButton } from '@/features/register-for-event';
import { ReviewForm } from '@/features/review-event';
import { formatFull, formatTime, fromNow, plural } from '@/shared/lib';
import { Avatar, Cover, ErrorState } from '@/shared/ui';

export const EventPage = () => {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: me } = useMeQuery();
  const query = useEventQuery(id);
  const { data: reviews } = useReviewsQuery(id, { skip: !query.data?.is_past });
  const event = query.data;

  if (query.isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (!event) return <ErrorState error={query.error} onRetry={query.refetch} />;

  const organizer = me?.role === 'organizer';
  const canReview =
    event.is_past && event.my_status === 'attended' && !reviews?.some((review) => review.user.id === me?.id);
  const fill = event.capacity ? Math.min(100, (event.seats_taken / event.capacity) * 100) : 0;

  return (
    <>
      <Button type="text" icon={<LeftOutlined />} onClick={() => navigate(-1)} className="back">
        Назад
      </Button>
      <Cover category={event.category.slug} image={event.cover} className="event-hero">
        <CategoryTag category={event.category} />
      </Cover>

      <div className="event-layout">
        <div className="event-layout__main">
          <h1>{event.title}</h1>
          <p className="lead">{event.summary}</p>
          {event.description && <p className="event-description">{event.description}</p>}

          {event.program.length > 0 && (
            <section className="panel">
              <div className="panel__head">
                <h2>Программа</h2>
              </div>
              <ol className="program">
                {event.program.map((item, index) => (
                  <li key={index}>
                    <time>{item.time}</time>
                    <span>{item.title}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {event.is_past && (
            <section className="panel">
              <div className="panel__head">
                <h2>Отзывы</h2>
                {event.rating && (
                  <span>
                    <StarFilled style={{ color: '#E5A100' }} /> {event.rating.toFixed(1)}
                  </span>
                )}
              </div>
              {canReview && <ReviewForm eventId={event.id} />}
              {reviews?.length ? (
                <ul className="reviews">
                  {reviews.map((review) => (
                    <li key={review.id}>
                      <Avatar name={review.user.name} src={review.user.avatar} size={36} />
                      <div>
                        <b>
                          <Link to={`/users/${review.user.id}`}>{review.user.name}</Link>
                        </b>
                        <Rate disabled value={review.rating} style={{ fontSize: 13 }} />
                        <small>{fromNow(review.created_at)}</small>
                        {review.text && <p>{review.text}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                !canReview && <p className="muted">Отзывов пока нет.</p>
              )}
            </section>
          )}
        </div>

        <aside className="event-layout__side">
          <section className="panel event-info">
            <ul className="meta meta--big">
              <li>
                <CalendarOutlined />
                <span>
                  {formatFull(event.starts_at)} — {formatTime(event.ends_at)}
                </span>
              </li>
              <li>
                {event.format === 'online' ? <VideoCameraOutlined /> : <EnvironmentOutlined />}
                <span>{event.location}</span>
              </li>
              <li>
                <TeamOutlined />
                <span>
                  {event.is_past ? 'Было' : 'Записалось'} {plural(event.seats_taken, ['человек', 'человека', 'человек'])}
                  {event.waitlist_count > 0 && `, в листе ожидания ${event.waitlist_count}`}
                </span>
              </li>
            </ul>
            {event.capacity !== null && !event.is_past && (
              <div className="seats">
                <div>
                  <i style={{ width: `${fill}%` }} />
                </div>
                <small>{seatsText(event)}</small>
              </div>
            )}
            <div className="event-info__points">
              <b>+{event.points}</b>
              <span>баллов за посещение</span>
            </div>
            {event.branch && <small className="muted">Для участников: {event.branch.name}</small>}

            {!organizer && (
              <div className="event-info__action">
                {event.my_status && <span className={`status status--${event.my_status}`}>{statusLabels[event.my_status]}</span>}
                {event.is_past && !event.my_status && <span className="muted">Событие уже прошло</span>}
                <RegisterButton event={event} size="large" block />
              </div>
            )}
            {organizer && (
              <div className="event-info__action">
                <Link to={`/studio/events/${event.id}`}>
                  <Button type="primary" size="large" block>
                    Участники и явка
                  </Button>
                </Link>
                <div className="form-pair">
                  <Link to={`/studio/events/${event.id}/edit`}>
                    <Button block>Изменить</Button>
                  </Link>
                  <DeleteEventButton eventId={event.id} title={event.title} />
                </div>
              </div>
            )}
          </section>
          {me && !organizer && event.my_status === 'going' && (
            <section className="panel">
              <UserLine user={{ id: me.id, name: me.name, nickname: me.nickname, avatar: me.avatar, branch_name: me.branch?.name ?? null, position: me.position }} />
              <p className="muted" style={{ margin: '10px 0 0' }}>
                Напомним о событии за день и за два часа.
              </p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
};
