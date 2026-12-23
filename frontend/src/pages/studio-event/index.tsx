import { Button, Skeleton } from 'antd';
import { Link, useParams } from 'react-router-dom';
import { useEventQuery } from '@/entities/event';
import { AttendanceTable } from '@/features/mark-attendance';
import { DeleteEventButton } from '@/features/manage-event';
import { formatFull, plural } from '@/shared/lib';
import { ErrorState, PageHeader } from '@/shared/ui';

export const StudioEventPage = () => {
  const id = Number(useParams().id);
  const query = useEventQuery(id);
  const event = query.data;

  if (query.isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (!event) return <ErrorState error={query.error} onRetry={query.refetch} />;

  return (
    <>
      <PageHeader
        title={event.title}
        text={`${formatFull(event.starts_at)} · ${event.location} · записано ${plural(event.seats_taken, ['человек', 'человека', 'человек'])}`}
        extra={
          <>
            <Link to={`/events/${event.id}`}>
              <Button>Как видят участники</Button>
            </Link>
            <Link to={`/studio/events/${event.id}/edit`}>
              <Button>Изменить</Button>
            </Link>
            <DeleteEventButton eventId={event.id} title={event.title} />
          </>
        }
      />
      <div className="panel">
        <AttendanceTable eventId={event.id} canMark={event.is_past} />
      </div>
    </>
  );
};
