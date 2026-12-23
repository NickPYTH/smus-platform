import { App, Button } from 'antd';
import { useDemoLoginMutation, useSession, type Role } from '@/entities/session';
import { errorText, useConfigQuery } from '@/shared/api';

/** Вход одной кнопкой для показа. Виден только при DEMO_MODE=1. */
export const DemoEntry = () => {
  const { data: config } = useConfigQuery();
  const [demoLogin, { isLoading, originalArgs }] = useDemoLoginMutation();
  const { signIn } = useSession();
  const { message } = App.useApp();

  if (!config?.demo_mode) return null;

  const enter = async (role: Role) => {
    const result = await demoLogin(role);
    if (result.data) signIn(result.data);
    else message.error(errorText(result.error));
  };

  return (
    <div className="demo-entry">
      <span>Посмотреть без регистрации</span>
      <div>
        <Button size="large" loading={isLoading && originalArgs === 'member'} onClick={() => enter('member')}>
          Как участник
        </Button>
        <Button size="large" loading={isLoading && originalArgs === 'organizer'} onClick={() => enter('organizer')}>
          Как организатор
        </Button>
      </div>
    </div>
  );
};
