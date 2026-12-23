import { App, Button, type ButtonProps } from 'antd';
import {
  useCancelRegistrationMutation,
  useRegisterForEventMutation,
  type EventItem,
} from '@/entities/event';
import { errorText } from '@/shared/api';

type Props = { event: EventItem; size?: ButtonProps['size']; block?: boolean };

export const RegisterButton = ({ event, size = 'middle', block = false }: Props) => {
  const [register, { isLoading: registering }] = useRegisterForEventMutation();
  const [cancel, { isLoading: cancelling }] = useCancelRegistrationMutation();
  const { message, modal } = App.useApp();

  if (event.is_past || event.my_status === 'attended' || event.my_status === 'missed') return null;

  const join = async () => {
    const result = await register(event.id);
    if (result.error) message.error(errorText(result.error));
    else if (result.data.my_status === 'waitlist')
      message.info('Мест нет, вы в листе ожидания. Сообщим, если место освободится.');
    else message.success('Вы записаны. Напомним о событии заранее.');
  };

  const leave = () =>
    modal.confirm({
      title: `Отменить запись на «${event.title}»?`,
      content: event.my_status === 'going' ? 'Место сразу перейдёт первому в листе ожидания.' : undefined,
      okText: 'Отменить запись',
      cancelText: 'Остаться',
      onOk: async () => {
        const result = await cancel(event.id);
        if (result.error) message.error(errorText(result.error));
      },
    });

  if (event.my_status) {
    return (
      <Button size={size} block={block} loading={cancelling} onClick={leave}>
        Отменить запись
      </Button>
    );
  }

  const full = event.capacity !== null && event.seats_taken >= event.capacity;
  return (
    <Button type="primary" size={size} block={block} loading={registering} onClick={join}>
      {full ? 'В лист ожидания' : 'Записаться'}
    </Button>
  );
};
