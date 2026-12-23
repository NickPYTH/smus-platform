import { Alert, Button, Form, Input } from 'antd';
import { useState } from 'react';
import {
  useLoginMutation,
  useRegisterMutation,
  useSession,
  type RegisterData,
} from '@/entities/session';
import { errorText, fieldErrors } from '@/shared/api';

const required = (message: string) => [{ required: true, whitespace: true, message }];

export const LoginForm = () => {
  const [login, { isLoading, error }] = useLoginMutation();
  const { signIn } = useSession();

  const submit = async (values: { email: string; password: string }) => {
    const result = await login(values);
    if (result.data) signIn(result.data);
  };

  return (
    <Form layout="vertical" size="large" requiredMark={false} onFinish={submit}>
      {error && <Alert type="error" showIcon title={errorText(error)} style={{ marginBottom: 18 }} />}
      <Form.Item name="email" label="Почта" rules={required('Введите почту')}>
        <Input type="email" autoComplete="email" placeholder="name@mail.ru" />
      </Form.Item>
      <Form.Item name="password" label="Пароль" rules={required('Введите пароль')}>
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={isLoading} block>
        Войти
      </Button>
    </Form>
  );
};

const FIELDS = ['name', 'nickname', 'email', 'phone', 'password'] as const;

/** 89991234567 -> +7 999 123-45-67 */
const formatPhone = (value: string) => {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('7') || digits.startsWith('8')) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  if (!digits) return value.startsWith('+') && value.length <= 2 ? value : '';
  const parts = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 8), digits.slice(8, 10)];
  return `+7 ${parts[0]}${parts[1] && ` ${parts[1]}`}${parts[2] && `-${parts[2]}`}${parts[3] && `-${parts[3]}`}`;
};

export const RegisterForm = () => {
  const [form] = Form.useForm<RegisterData>();
  const [register, { isLoading }] = useRegisterMutation();
  const [commonError, setCommonError] = useState<string | null>(null);
  const { signIn } = useSession();

  const submit = async (values: RegisterData) => {
    setCommonError(null);
    const result = await register(values);
    if (result.data) {
      signIn(result.data);
      return;
    }
    const errors = fieldErrors(result.error, FIELDS);
    if (errors.length) form.setFields(errors as Parameters<typeof form.setFields>[0]);
    else setCommonError(errorText(result.error));
  };

  return (
    <Form form={form} layout="vertical" size="large" requiredMark={false} onFinish={submit}>
      {commonError && <Alert type="error" showIcon title={commonError} style={{ marginBottom: 18 }} />}
      <div className="form-pair">
        <Form.Item name="name" label="Имя и фамилия" rules={required('Напишите, как вас зовут')}>
          <Input autoComplete="name" placeholder="Анна Иванова" maxLength={150} />
        </Form.Item>
        <Form.Item name="nickname" label="Никнейм" rules={required('Придумайте никнейм')}>
          <Input prefix="@" autoComplete="username" placeholder="anna" maxLength={32} />
        </Form.Item>
      </div>
      <Form.Item
        name="email"
        label="Почта"
        rules={[...required('Введите почту'), { type: 'email', message: 'Проверьте адрес почты' }]}
      >
        <Input type="email" autoComplete="email" placeholder="Можно личную" />
      </Form.Item>
      <Form.Item
        name="phone"
        label="Телефон"
        normalize={formatPhone}
        rules={required('Введите телефон')}
      >
        <Input type="tel" autoComplete="tel" placeholder="+7 999 123-45-67" />
      </Form.Item>
      <Form.Item name="password" label="Пароль" rules={[...required('Придумайте пароль'), { min: 8, message: 'Не короче 8 символов' }]}>
        <Input.Password autoComplete="new-password" placeholder="Не короче 8 символов" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={isLoading} block>
        Создать аккаунт
      </Button>
    </Form>
  );
};
