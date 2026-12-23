import { App, Button, Form, Select, Skeleton } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useUpdateMeMutation } from '@/entities/user';
import { errorText, useBranchesQuery, useCategoriesQuery } from '@/shared/api';

type Values = { branch_id: number; interest_ids: number[] };

export const OnboardingForm = () => {
  const { data: branches } = useBranchesQuery();
  const { data: categories } = useCategoriesQuery();
  const [update, { isLoading }] = useUpdateMeMutation();
  const { message } = App.useApp();
  const navigate = useNavigate();

  if (!branches || !categories) return <Skeleton active paragraph={{ rows: 5 }} />;

  const submit = async (values: Values) => {
    const result = await update({ ...values, onboarded: true });
    if (result.error) message.error(errorText(result.error));
    else navigate('/', { replace: true });
  };

  return (
    <Form layout="vertical" size="large" requiredMark={false} onFinish={submit}>
      <Form.Item name="branch_id" label="Филиал" rules={[{ required: true, message: 'Выберите филиал' }]}>
        <Select
          placeholder="Где вы работаете"
          options={branches.map((branch) => ({
            value: branch.id,
            label: `${branch.name}, ${branch.city}`,
          }))}
        />
      </Form.Item>
      <Form.Item
        name="interest_ids"
        label="Что вам интересно"
        extra="По интересам подберём события. Можно выбрать несколько."
        rules={[{ required: true, message: 'Выберите хотя бы одно направление' }]}
      >
        <Select
          mode="multiple"
          placeholder="Направления"
          options={categories.map((category) => ({ value: category.id, label: category.name }))}
        />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={isLoading} block>
        Показать события
      </Button>
    </Form>
  );
};
