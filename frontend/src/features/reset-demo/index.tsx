import { ReloadOutlined } from '@ant-design/icons';
import { App, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useDemoLoginMutation, useResetDemoMutation, useSession } from '@/entities/session';
import { errorText, useConfigQuery } from '@/shared/api';

/** Удаляет всё, что создали во время показа, и снова входит организатором. */
export const ResetDemoButton = () => {
  const { data: config } = useConfigQuery();
  const [reset, { isLoading: resetting }] = useResetDemoMutation();
  const [demoLogin, { isLoading: entering }] = useDemoLoginMutation();
  const { signIn } = useSession();
  const { message, modal } = App.useApp();
  const navigate = useNavigate();

  if (!config?.demo_mode) return null;

  const confirm = () =>
    modal.confirm({
      title: 'Вернуть демо в исходное состояние?',
      content:
        'Удалим аккаунты, зарегистрированные за показ, их записи и отзывы. События, явка и баллы снова станут как в начале.',
      okText: 'Сбросить',
      cancelText: 'Отмена',
      onOk: async () => {
        const result = await reset();
        if (result.error) {
          message.error(errorText(result.error));
          return;
        }
        const login = await demoLogin('organizer');
        if (login.data) {
          signIn(login.data);
          navigate('/studio');
          message.success('Демо сброшено');
        }
      },
    });

  return (
    <Button icon={<ReloadOutlined />} loading={resetting || entering} onClick={confirm}>
      Сбросить демо
    </Button>
  );
};
