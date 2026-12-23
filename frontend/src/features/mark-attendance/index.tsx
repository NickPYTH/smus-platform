import { App, Button, Checkbox, Table, Tag } from 'antd';
import { useState } from 'react';
import {
  useMarkAttendanceMutation,
  useParticipantsQuery,
  type Participant,
  type RegistrationStatus,
} from '@/entities/event';
import { UserLine } from '@/entities/user';
import { errorText } from '@/shared/api';
import { plural } from '@/shared/lib';
import { ErrorState, PanelSkeleton } from '@/shared/ui';

const marks: Partial<Record<RegistrationStatus, { text: string; color: string }>> = {
  attended: { text: 'Был', color: 'success' },
  missed: { text: 'Не был', color: 'error' },
  waitlist: { text: 'Лист ожидания', color: 'default' },
};

/** Отметка явки списком: организатор отмечает всех, кто пришёл. */
export const AttendanceTable = ({ eventId, canMark }: { eventId: number; canMark: boolean }) => {
  const { data, isLoading, error, refetch } = useParticipantsQuery(eventId);
  const [mark, { isLoading: saving }] = useMarkAttendanceMutation();
  const [selected, setSelected] = useState<number[]>([]);
  const { message } = App.useApp();

  if (isLoading) return <PanelSkeleton />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;

  const going = data.filter((item) => item.status === 'going');
  const ids = selected.length ? selected : going.map((item) => item.id);

  const apply = async (status: RegistrationStatus) => {
    const result = await mark({ id: eventId, registration_ids: ids, status });
    if (result.error) message.error(errorText(result.error));
    else {
      setSelected([]);
      message.success(
        status === 'attended'
          ? `Отмечено: ${plural(result.data.updated, ['участник', 'участника', 'участников'])}. Баллы начислены.`
          : 'Отметки обновлены',
      );
    }
  };

  return (
    <div className="attendance">
      {canMark && going.length > 0 && (
        <div className="attendance__bar">
          <span>
            {selected.length
              ? `Выбрано: ${selected.length}`
              : `Не отмечено: ${going.length}. Если никого не выбрать, действие применится ко всем.`}
          </span>
          <div>
            <Button type="primary" loading={saving} onClick={() => apply('attended')}>
              {selected.length ? 'Отметить выбранных' : 'Отметить всех'}
            </Button>
            <Button loading={saving} onClick={() => apply('missed')}>
              {selected.length ? 'Выбранные не пришли' : 'Остальные не пришли'}
            </Button>
          </div>
        </div>
      )}
      {!canMark && <p className="muted">Отметить явку можно после начала события.</p>}
      <Table<Participant>
        rowKey="id"
        dataSource={data}
        pagination={false}
        scroll={{ x: 520 }}
        locale={{ emptyText: 'Пока никто не записался' }}
        rowSelection={
          canMark
            ? {
                selectedRowKeys: selected,
                onChange: (keys) => setSelected(keys as number[]),
                getCheckboxProps: (item) => ({ disabled: item.status === 'waitlist' }),
                columnTitle: (
                  <Checkbox
                    checked={going.length > 0 && selected.length === going.length}
                    indeterminate={selected.length > 0 && selected.length < going.length}
                    onChange={(event) => setSelected(event.target.checked ? going.map((item) => item.id) : [])}
                  />
                ),
              }
            : undefined
        }
        columns={[
          { title: 'Участник', dataIndex: 'user', render: (_, item) => <UserLine user={item.user} size={34} /> },
          {
            title: 'Статус',
            dataIndex: 'status',
            width: 160,
            render: (status: RegistrationStatus) => {
              const mark = marks[status];
              return mark ? <Tag color={mark.color}>{mark.text}</Tag> : <Tag color="processing">Записан</Tag>;
            },
          },
        ]}
      />
    </div>
  );
};
