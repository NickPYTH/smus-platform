import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Calendar, Input, Segmented } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EventCard, EventRow, useEventsQuery, type EventItem } from '@/entities/event';
import { RegisterButton } from '@/features/register-for-event';
import { useCategoriesQuery, type CategorySlug } from '@/shared/api';
import { formatTime } from '@/shared/lib';
import { CardsSkeleton, EmptyState, ErrorState, PageHeader } from '@/shared/ui';

type Tab = 'upcoming' | 'calendar' | 'mine' | 'past';

export const EventsPage = () => {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'upcoming';
  const category = (params.get('category') as CategorySlug) || undefined;
  const [search, setSearch] = useState('');
  const { data: categories } = useCategoriesQuery();

  const period = tab === 'past' ? 'past' : tab === 'mine' ? 'all' : 'upcoming';
  const query = useEventsQuery({ period, category, search: search || undefined, mine: tab === 'mine' ? 1 : undefined });
  const events = query.data ?? [];

  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader title="События" text="Записывайтесь, приходите и получайте баллы" />
      <div className="toolbar">
        <Segmented<Tab>
          value={tab}
          onChange={(value) => set('tab', value === 'upcoming' ? undefined : value)}
          options={[
            { label: 'Афиша', value: 'upcoming' },
            { label: 'Календарь', value: 'calendar' },
            { label: 'Мои записи', value: 'mine' },
            { label: 'Прошедшие', value: 'past' },
          ]}
        />
        <Input.Search
          allowClear
          placeholder="Найти событие"
          onSearch={setSearch}
          style={{ maxWidth: 280 }}
        />
      </div>
      <div className="chips">
        <button type="button" className={!category ? 'is-active' : ''} onClick={() => set('category')}>
          Все
        </button>
        {categories?.map((item) => (
          <button
            key={item.slug}
            type="button"
            className={category === item.slug ? 'is-active' : ''}
            style={category === item.slug ? { background: item.color, borderColor: item.color } : undefined}
            onClick={() => set('category', category === item.slug ? undefined : item.slug)}
          >
            <i style={{ background: item.color }} />
            {item.name}
          </button>
        ))}
      </div>

      {query.isLoading ? (
        <CardsSkeleton count={6} />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={query.refetch} />
      ) : tab === 'calendar' ? (
        <MonthCalendar events={events} />
      ) : events.length === 0 ? (
        <EmptyState
          title={tab === 'mine' ? 'Вы пока никуда не записаны' : 'Ничего не нашлось'}
          text={tab === 'mine' ? 'Загляните в афишу — там есть из чего выбрать.' : 'Попробуйте другое направление или слово.'}
          action={
            tab === 'mine' && (
              <Button type="primary" onClick={() => set('tab')}>
                Открыть афишу
              </Button>
            )
          }
        />
      ) : (
        <div className="event-grid">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              action={tab !== 'past' && !event.is_past ? <RegisterButton event={event} /> : undefined}
            />
          ))}
        </div>
      )}
    </>
  );
};

const MonthCalendar = ({ events }: { events: EventItem[] }) => {
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const byDay = (date: Dayjs) => events.filter((event) => dayjs(event.starts_at).isSame(date, 'day'));

  return (
    <div className="panel calendar">
      <Calendar
        value={month}
        onChange={setMonth}
        headerRender={() => (
          <div className="calendar__head">
            <Button icon={<LeftOutlined />} aria-label="Предыдущий месяц" onClick={() => setMonth(month.subtract(1, 'month'))} />
            <b>{month.format('MMMM YYYY')}</b>
            <Button icon={<RightOutlined />} aria-label="Следующий месяц" onClick={() => setMonth(month.add(1, 'month'))} />
          </div>
        )}
        cellRender={(date, info) =>
          info.type === 'date' ? (
            <ul className="calendar__events">
              {byDay(date).map((event) => (
                <li key={event.id} style={{ background: event.category.color }} title={event.title}>
                  {formatTime(event.starts_at)} {event.title}
                </li>
              ))}
            </ul>
          ) : null
        }
      />
      <div className="calendar__list">
        {events
          .filter((event) => dayjs(event.starts_at).isSame(month, 'month'))
          .map((event) => (
            <EventRow key={event.id} event={event} action={<RegisterButton event={event} size="small" />} />
          ))}
      </div>
    </div>
  );
};
