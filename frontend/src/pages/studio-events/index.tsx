import { PlusOutlined } from '@ant-design/icons';
import { Button, Segmented, Table, Tag } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CategoryTag, useEventsQuery, type EventItem } from '@/entities/event';
import { formatDayTime } from '@/shared/lib';
import { ErrorState, PageHeader, PanelSkeleton } from '@/shared/ui';

type Tab = 'upcoming' | 'past';

export const StudioEventsPage = () => {
  const [tab, setTab] = useState<Tab>('upcoming');
  const query = useEventsQuery({ period: tab });

  return (
    <>
      <PageHeader
        title="События"
        extra={
          <Link to="/studio/events/new">
            <Button type="primary" icon={<PlusOutlined />}>
              Новое событие
            </Button>
          </Link>
        }
      />
      <div className="toolbar">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Будущие', value: 'upcoming' },
            { label: 'Прошедшие', value: 'past' },
          ]}
        />
      </div>
      {query.isLoading ? (
        <PanelSkeleton rows={8} />
      ) : query.error || !query.data ? (
        <ErrorState error={query.error} onRetry={query.refetch} />
      ) : (
        <div className="panel panel--table">
          <Table<EventItem>
            rowKey="id"
            dataSource={query.data}
            pagination={false}
            scroll={{ x: 760 }}
            columns={[
              {
                title: 'Событие',
                dataIndex: 'title',
                render: (_, event) => (
                  <div className="table-event">
                    <Link to={`/studio/events/${event.id}`}>{event.title}</Link>
                    <CategoryTag category={event.category} />
                  </div>
                ),
              },
              { title: 'Когда', dataIndex: 'starts_at', render: (value: string) => formatDayTime(value), width: 190 },
              {
                title: 'Записано',
                width: 130,
                render: (_, event) =>
                  `${event.seats_taken}${event.capacity ? ` / ${event.capacity}` : ''}${
                    event.waitlist_count ? ` +${event.waitlist_count}` : ''
                  }`,
              },
              {
                title: 'Статус',
                width: 170,
                render: (_, event) =>
                  !event.is_past ? (
                    <Tag color="processing">Запись открыта</Tag>
                  ) : event.rating ? (
                    <Tag color="success">★ {event.rating.toFixed(1)}</Tag>
                  ) : (
                    <Tag>Прошло</Tag>
                  ),
              },
              {
                title: '',
                width: 120,
                render: (_, event) => (
                  <Link to={event.is_past ? `/studio/events/${event.id}` : `/studio/events/${event.id}/edit`}>
                    {event.is_past ? 'Участники' : 'Изменить'}
                  </Link>
                ),
              },
            ]}
          />
        </div>
      )}
    </>
  );
};
