import { App, Button, Form, Input, Select } from 'antd';
import { useEffect } from 'react';
import { useMeQuery, useUpdateMeMutation, type MeUpdate } from '@/entities/user';
import { errorText, fieldErrors, useBranchesQuery, useCategoriesQuery } from '@/shared/api';

type Values = Required<Omit<MeUpdate, 'onboarded' | 'branch_id'>> & { branch_id: number };

const FIELDS = ['name', 'nickname', 'phone', 'position', 'about', 'branch_id', 'interest_ids'];

export const ProfileForm = () => {
  const [form] = Form.useForm<Values>();
  const { data: me } = useMeQuery();
  const { data: branches } = useBranchesQuery();
  const { data: categories } = useCategoriesQuery();
  const [update, { isLoading }] = useUpdateMeMutation();
  const { message } = App.useApp();

  useEffect(() => {
    if (!me) return;
    form.setFieldsValue({
      name: me.name,
      nickname: me.nickname,
      phone: me.phone,
      position: me.position,
      about: me.about,
      branch_id: me.branch?.id as number,
      interest_ids: me.interests.map((category) => category.id),
    });
  }, [me, form]);

  const submit = async (values: Values) => {
    const result = await update(values);
    if (result.data) {
      message.success('Профиль сохранён');
      return;
    }
    const errors = fieldErrors(result.error, FIELDS);
    if (errors.length) form.setFields(errors as Parameters<typeof form.setFields>[0]);
    else message.error(errorText(result.error));
  };

  return (
    <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
      <div className="form-pair">
        <Form.Item name="name" label="Имя и фамилия" rules={[{ required: true, message: 'Укажите имя' }]}>
          <Input maxLength={150} />
        </Form.Item>
        <Form.Item name="nickname" label="Никнейм" rules={[{ required: true, message: 'Укажите никнейм' }]}>
          <Input prefix="@" maxLength={32} />
        </Form.Item>
      </div>
      <div className="form-pair">
        <Form.Item name="phone" label="Телефон" rules={[{ required: true, message: 'Укажите телефон' }]}>
          <Input type="tel" />
        </Form.Item>
        <Form.Item name="position" label="Должность">
          <Input maxLength={120} placeholder="Например, инженер" />
        </Form.Item>
      </div>
      <Form.Item name="branch_id" label="Филиал">
        <Select
          options={branches?.map((branch) => ({
            value: branch.id,
            label: `${branch.name}, ${branch.city}`,
          }))}
        />
      </Form.Item>
      <Form.Item name="interest_ids" label="Интересы">
        <Select
          mode="multiple"
          options={categories?.map((category) => ({ value: category.id, label: category.name }))}
        />
      </Form.Item>
      <Form.Item name="about" label="О себе" extra="Видно другим участникам">
        <Input.TextArea rows={3} maxLength={400} showCount placeholder="Чем занимаетесь, что интересно" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={isLoading}>
        Сохранить
      </Button>
    </Form>
  );
};
