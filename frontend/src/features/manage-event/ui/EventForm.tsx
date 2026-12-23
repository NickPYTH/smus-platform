import { DeleteOutlined, PictureOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, DatePicker, Form, Input, InputNumber, Radio, Select, TimePicker, Upload } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CategoryTag, useSaveEventMutation, type EventItem } from '@/entities/event';
import { errorText, fieldErrors, useBranchesQuery, useCategoriesQuery } from '@/shared/api';
import { Cover } from '@/shared/ui';

type Values = {
  title: string;
  summary: string;
  description: string;
  category_id: number;
  branch_id?: number;
  format: 'offline' | 'online';
  location: string;
  date: Dayjs;
  start: Dayjs;
  end: Dayjs;
  capacity?: number;
  points: number;
  program: { time?: Dayjs; title?: string }[];
};

const FIELDS = [
  'title', 'summary', 'description', 'category_id', 'branch_id', 'format', 'location',
  'starts_at', 'ends_at', 'capacity', 'points', 'cover', 'program',
];

type Props = { event?: EventItem };

export const EventForm = ({ event }: Props) => {
  const [form] = Form.useForm<Values>();
  const values = Form.useWatch([], form) as Partial<Values> | undefined;
  const { data: categories } = useCategoriesQuery();
  const { data: branches } = useBranchesQuery();
  const [save, { isLoading }] = useSaveEventMutation();
  const [cover, setCover] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(event?.cover ?? null);
  const { message } = App.useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!cover) return;
    const url = URL.createObjectURL(cover);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  const initial: Partial<Values> = event
    ? {
        title: event.title,
        summary: event.summary,
        description: event.description,
        category_id: event.category.id,
        branch_id: event.branch?.id,
        format: event.format,
        location: event.location,
        date: dayjs(event.starts_at),
        start: dayjs(event.starts_at),
        end: dayjs(event.ends_at),
        capacity: event.capacity ?? undefined,
        points: event.points,
        program: event.program.map((item) => ({
          title: item.title,
          time: item.time ? dayjs(item.time, 'HH:mm') : undefined,
        })),
      }
    : {
        format: 'offline',
        points: 50,
        date: dayjs().add(7, 'day'),
        start: dayjs().hour(18).minute(0),
        end: dayjs().hour(20).minute(0),
        program: [],
      };

  const submit = async (data: Values) => {
    const starts = data.date.hour(data.start.hour()).minute(data.start.minute()).second(0);
    const ends = data.date.hour(data.end.hour()).minute(data.end.minute()).second(0);
    if (!ends.isAfter(starts)) {
      form.setFields([{ name: 'end', errors: ['Окончание должно быть позже начала'] }]);
      return;
    }
    const body = new FormData();
    body.append('title', data.title);
    body.append('summary', data.summary);
    body.append('description', data.description ?? '');
    body.append('category_id', String(data.category_id));
    body.append('branch_id', data.branch_id ? String(data.branch_id) : '');
    body.append('format', data.format);
    body.append('location', data.location);
    body.append('starts_at', starts.toISOString());
    body.append('ends_at', ends.toISOString());
    if (data.capacity) body.append('capacity', String(data.capacity));
    body.append('points', String(data.points));
    body.append(
      'program',
      JSON.stringify(
        (data.program ?? [])
          .filter((item) => item?.title?.trim())
          .map((item) => ({ time: item.time?.format('HH:mm') ?? '', title: item.title })),
      ),
    );
    if (cover) body.append('cover', cover);

    const result = await save({ id: event?.id, body });
    if (result.data) {
      message.success(event ? 'Событие сохранено' : 'Событие опубликовано');
      navigate(`/events/${result.data.id}`);
      return;
    }
    const errors = fieldErrors(result.error, FIELDS);
    const renamed = errors.map((error) => ({
      ...error,
      name: error.name === 'starts_at' ? 'start' : error.name === 'ends_at' ? 'end' : error.name,
    }));
    if (renamed.length) form.setFields(renamed as Parameters<typeof form.setFields>[0]);
    message.error(errorText(result.error, 'Проверьте поля формы'));
  };

  const category = categories?.find((item) => item.id === values?.category_id);

  return (
    <div className="event-form">
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={initial}
        onFinish={submit}
      >
        <Form.Item name="title" label="Название" rules={[{ required: true, message: 'Дайте событию название' }]}>
          <Input maxLength={120} placeholder="Например, Новогодний квиз" />
        </Form.Item>
        <Form.Item name="summary" label="Коротко" rules={[{ required: true, message: 'Одна строка для карточки' }]}>
          <Input maxLength={160} showCount placeholder="Одна строка для карточки" />
        </Form.Item>
        <Form.Item name="description" label="Описание">
          <Input.TextArea rows={4} maxLength={2000} placeholder="Для кого, что будет, что взять с собой" />
        </Form.Item>
        <div className="form-pair">
          <Form.Item name="category_id" label="Направление" rules={[{ required: true, message: 'Выберите направление' }]}>
            <Select options={categories?.map((item) => ({ value: item.id, label: item.name }))} />
          </Form.Item>
          <Form.Item name="branch_id" label="Для кого" extra="Пусто — для всех филиалов">
            <Select allowClear options={branches?.map((item) => ({ value: item.id, label: item.name }))} />
          </Form.Item>
        </div>
        <div className="form-pair">
          <Form.Item name="format" label="Формат">
            <Radio.Group
              optionType="button"
              options={[
                { value: 'offline', label: 'Очно' },
                { value: 'online', label: 'Онлайн' },
              ]}
            />
          </Form.Item>
          <Form.Item name="location" label="Место" rules={[{ required: true, message: 'Укажите место или ссылку' }]}>
            <Input maxLength={200} placeholder="Зал, адрес или «Видеоконференция»" />
          </Form.Item>
        </div>
        <div className="form-triple">
          <Form.Item name="date" label="Дата" rules={[{ required: true, message: 'Выберите дату' }]}>
            <DatePicker format="D MMMM YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="start" label="Начало" rules={[{ required: true, message: 'Укажите время' }]}>
            <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="end" label="Окончание" rules={[{ required: true, message: 'Укажите время' }]}>
            <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <div className="form-pair">
          <Form.Item name="capacity" label="Количество мест" extra="Пусто — без ограничений">
            <InputNumber min={1} max={1000} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="points" label="Баллы за посещение" rules={[{ required: true, message: 'Укажите баллы' }]}>
            <InputNumber min={0} max={500} step={10} style={{ width: '100%' }} />
          </Form.Item>
        </div>

        <Form.Item label="Программа">
          <Form.List name="program">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field) => (
                  <div className="program-row" key={field.key}>
                    <Form.Item name={[field.name, 'time']} noStyle>
                      <TimePicker format="HH:mm" minuteStep={5} placeholder="Время" />
                    </Form.Item>
                    <Form.Item name={[field.name, 'title']} noStyle>
                      <Input placeholder="Что будет" maxLength={200} />
                    </Form.Item>
                    <Button type="text" icon={<DeleteOutlined />} aria-label="Убрать пункт" onClick={() => remove(field.name)} />
                  </div>
                ))}
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({})} block>
                  Добавить пункт
                </Button>
              </>
            )}
          </Form.List>
        </Form.Item>

        <Form.Item label="Обложка" extra="Без обложки будет рисунок направления">
          <Upload
            accept="image/png,image/jpeg,image/webp"
            showUploadList={false}
            beforeUpload={(file) => {
              setCover(file);
              return false;
            }}
          >
            <Button icon={<PictureOutlined />}>{cover ? cover.name : 'Загрузить картинку'}</Button>
          </Upload>
        </Form.Item>

        <Button type="primary" size="large" htmlType="submit" loading={isLoading}>
          {event ? 'Сохранить' : 'Опубликовать'}
        </Button>
      </Form>

      <aside className="event-form__preview">
        <span className="muted">Так событие увидят участники</span>
        <article className="event-card">
          <Cover category={category?.slug ?? 'science'} image={preview} className="event-card__cover">
            {category && <CategoryTag category={category} />}
            <span className="points-badge">+{values?.points ?? 0}</span>
          </Cover>
          <div className="event-card__body">
            <h3>{values?.title || 'Название события'}</h3>
            <p>{values?.summary || 'Короткое описание'}</p>
            <ul className="meta">
              <li>
                {values?.date ? values.date.format('dd, D MMMM') : 'Дата'}
                {values?.start ? `, ${values.start.format('HH:mm')}` : ''}
              </li>
              <li>{values?.location || 'Место'}</li>
            </ul>
          </div>
        </article>
      </aside>
    </div>
  );
};
