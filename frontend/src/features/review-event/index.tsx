import { App, Button, Form, Input, Rate } from 'antd';
import { useState } from 'react';
import { useLeaveReviewMutation, useReviewsQuery } from '@/entities/event';
import { errorText } from '@/shared/api';

export const ReviewForm = ({ eventId }: { eventId: number }) => {
  const [form] = Form.useForm<{ rating: number; text: string }>();
  const [leave, { isLoading }] = useLeaveReviewMutation();
  const { data: reviews } = useReviewsQuery(eventId);
  const [done, setDone] = useState(false);
  const { message } = App.useApp();

  const submit = async ({ rating, text }: { rating: number; text?: string }) => {
    const result = await leave({ id: eventId, rating, text: text ?? '' });
    if (result.error) message.error(errorText(result.error));
    else {
      setDone(true);
      message.success('Спасибо за отзыв! +10 баллов');
    }
  };

  if (done) return <p className="muted">Спасибо! Ваш отзыв опубликован.</p>;

  return (
    <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
      <Form.Item
        name="rating"
        label="Как прошло?"
        rules={[{ required: true, message: 'Поставьте оценку' }]}
      >
        <Rate />
      </Form.Item>
      <Form.Item name="text" label="Что понравилось, что улучшить">
        <Input.TextArea rows={3} maxLength={500} showCount placeholder="Необязательно" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={isLoading}>
        Отправить отзыв
      </Button>
      {reviews && <span className="muted" style={{ marginLeft: 12 }}>За отзыв +10 баллов</span>}
    </Form>
  );
};
