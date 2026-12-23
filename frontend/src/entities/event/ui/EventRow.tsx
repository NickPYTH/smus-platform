import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { formatDayTime } from '@/shared/lib';
import { Cover } from '@/shared/ui';
import type { EventItem } from '../api/eventApi';
import { seatsText, statusLabels } from './labels';

/** Компактная строка события: чат консультанта и списки. */
export const EventRow = ({ event, action }: { event: EventItem; action?: ReactNode }) => (
  <article className="event-row">
    <Cover category={event.category.slug} image={event.cover} className="event-row__cover" />
    <div className="event-row__text">
      <Link to={`/events/${event.id}`}>{event.title}</Link>
      <small>
        {formatDayTime(event.starts_at)} ·{' '}
        {event.my_status ? statusLabels[event.my_status] : seatsText(event)}
      </small>
    </div>
    {action}
  </article>
);
