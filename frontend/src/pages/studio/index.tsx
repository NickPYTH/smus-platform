import { PlusOutlined, WarningOutlined } from '@ant-design/icons';
import { Alert, Button, Progress } from 'antd';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { useEventsQuery } from '@/entities/event';
import { useStatsQuery } from '@/entities/stats';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { colors } from '@/shared/config';
import { formatDayTime } from '@/shared/lib';
import { ErrorState, PageHeader, Panel, PanelSkeleton } from '@/shared/ui';

export const StudioPage = () => {
  const stats = useStatsQuery();
  const { data: past } = useEventsQuery({ period: 'past' });

  if (stats.isLoading) return <PanelSkeleton rows={10} />;
  if (!stats.data) return <ErrorState error={stats.error} onRetry={stats.refetch} />;
  const data = stats.data;
  // Какие именно события не отмечены, сервер не сообщает: показываем последние прошедшие.
  const unmarked = data.unmarked_events > 0 ? (past?.slice(0, 3) ?? []) : [];

  const cards = [
    { label: 'Участников', value: data.members, hint: `+${data.new_members} за 30 дней` },
    { label: 'Активных за 30 дней', value: data.active_members, hint: 'были хотя бы на одном событии' },
    { label: 'Явка', value: data.attendance === null ? '—' : `${data.attendance}%`, hint: 'по отмеченным событиям' },
    { label: 'Средняя оценка', value: data.rating ? data.rating.toFixed(1) : '—', hint: 'по отзывам' },
    { label: 'Записей на ближайшие', value: data.upcoming_registrations, hint: `${data.upcoming_events} событий впереди` },
  ];

  const months = data.months.map((item) => ({ ...item, name: dayjs(item.month).format('MMM') }));

  return (
    <>
      <PageHeader
        title="Кабинет СМУС"
        text="Вовлечённость молодых сотрудников по всем филиалам"
        extra={
          <Link to="/studio/events/new">
            <Button type="primary" icon={<PlusOutlined />}>
              Новое событие
            </Button>
          </Link>
        }
      />
      {data.unmarked_events > 0 && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          title={`Не отмечена явка: ${data.unmarked_events}`}
          description={
            <span>
              Пока явка не отмечена, участники не получают баллы.{' '}
              {unmarked.length > 0 && 'Последние прошедшие: '}
              {unmarked.map((event, index) => (
                <span key={event.id}>
                  {index > 0 && ', '}
                  <Link to={`/studio/events/${event.id}`}>{event.title}</Link>
                </span>
              ))}
            </span>
          }
          style={{ marginBottom: 20 }}
        />
      )}

      <div className="stat-grid">
        {cards.map((card) => (
          <div className="stat" key={card.label}>
            <small>{card.label}</small>
            <strong>{card.value}</strong>
            <span>{card.hint}</span>
          </div>
        ))}
      </div>

      <div className="studio-grid">
        <Panel title="Записи и посещения по месяцам">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={months} barGap={4}>
              <CartesianGrid vertical={false} stroke={colors.line} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
              <Tooltip cursor={{ fill: '#F4F5F9' }} />
              <Legend />
              <Bar dataKey="registered" name="Записались" fill="#C9D2FF" radius={[6, 6, 0, 0]} />
              <Bar dataKey="attended" name="Пришли" fill={colors.brand} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Посещения по направлениям">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={data.categories} dataKey="attended" nameKey="name" innerRadius={64} outerRadius={100} paddingAngle={2}>
                {data.categories.map((item) => (
                  <Cell key={item.slug} fill={item.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <Panel title="Филиалы">
        <div className="branch-table">
          <div className="branch-table__head">
            <span>Филиал</span>
            <span>Участников</span>
            <span>Активных</span>
            <span>Явка</span>
          </div>
          {data.branches.map((branch) => (
            <div className="branch-table__row" key={branch.id}>
              <b>{branch.name}</b>
              <span>{branch.members}</span>
              <span>{branch.active}</span>
              <span>
                {branch.attendance === null ? (
                  '—'
                ) : (
                  <Progress percent={branch.attendance} size="small" railColor={colors.line} />
                )}
              </span>
            </div>
          ))}
        </div>
      </Panel>

      {past && past.length > 0 && (
        <Panel title="Последние события" className="studio-recent">
          <ul className="recent">
            {past.slice(0, 5).map((event) => (
              <li key={event.id}>
                <Link to={`/studio/events/${event.id}`}>{event.title}</Link>
                <small>{formatDayTime(event.starts_at)}</small>
                <span>{event.rating ? `★ ${event.rating.toFixed(1)}` : 'без оценок'}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
};
