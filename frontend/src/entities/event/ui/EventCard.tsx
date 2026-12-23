import { CalendarOutlined, EnvironmentOutlined, StarFilled, TeamOutlined, VideoCameraOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { formatDayTime } from '@/shared/lib';
import { Cover } from '@/shared/ui';
import type { EventItem } from '../api/eventApi';
import { CategoryTag, seatsText, statusLabels } from './labels';

type Props = { event: EventItem; action?: ReactNode };

export const EventCard = ({ event, action }: Props) => (
  <article className="event-card">
    <Cover category={event.category.slug} image={event.cover} className="event-card__cover">
      <CategoryTag category={event.category} />
      <span className="points-badge">+{event.points}</span>
    </Cover>
    <div className="event-card__body">
      <h3>
        {/* Ссылка растянута на всю карточку, кнопка лежит выше неё. */}
        <Link to={`/events/${event.id}`} className="stretched">
          {event.title}
        </Link>
      </h3>
      <p>{event.summary}</p>
      <ul className="meta">
        <li>
          <CalendarOutlined /> {formatDayTime(event.starts_at)}
        </li>
        <li>
          {event.format === 'online' ? <VideoCameraOutlined /> : <EnvironmentOutlined />}
          <span>{event.format === 'online' ? 'Онлайн' : event.location}</span>
        </li>
        <li>
          {event.is_past && event.rating ? (
            <>
              <StarFilled style={{ color: '#E5A100' }} /> {event.rating.toFixed(1)}
            </>
          ) : (
            <>
              <TeamOutlined /> {event.is_past ? `Участников: ${event.seats_taken}` : seatsText(event)}
            </>
          )}
        </li>
      </ul>
      <div className="event-card__foot">
        {event.my_status ? (
          <span className={`status status--${event.my_status}`}>{statusLabels[event.my_status]}</span>
        ) : (
          <span />
        )}
        {action && <div className="event-card__action">{action}</div>}
      </div>
    </div>
  </article>
);
