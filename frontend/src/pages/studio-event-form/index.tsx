import { Skeleton } from 'antd';
import { useParams } from 'react-router-dom';
import { useEventQuery } from '@/entities/event';
import { EventForm } from '@/features/manage-event';
import { ErrorState, PageHeader } from '@/shared/ui';

export const StudioEventFormPage = () => {
  const { id } = useParams();
  const query = useEventQuery(Number(id), { skip: !id });

  if (id && query.isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (id && !query.data) return <ErrorState error={query.error} onRetry={query.refetch} />;

  return (
    <>
      <PageHeader title={id ? 'Изменить событие' : 'Новое событие'} />
      <EventForm event={query.data} />
    </>
  );
};
