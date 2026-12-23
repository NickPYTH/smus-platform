import { App, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useDeleteEventMutation } from '@/entities/event';
import { errorText } from '@/shared/api';

export const DeleteEventButton = ({ eventId, title }: { eventId: number; title: string }) => {
  const [remove, { isLoading }] = useDeleteEventMutation();
  const { message, modal } = App.useApp();
  const navigate = useNavigate();

  const confirm = () =>
    modal.confirm({
      title: `Удалить «${title}»?`,
      content: 'Записи участников и отзывы тоже удалятся. Это нельзя отменить.',
      okText: 'Удалить',
      okButtonProps: { danger: true },
      cancelText: 'Отмена',
      onOk: async () => {
        const result = await remove(eventId);
        if (result.error) message.error(errorText(result.error));
        else navigate('/studio/events');
      },
    });

  return (
    <Button danger loading={isLoading} onClick={confirm}>
      Удалить
    </Button>
  );
};
