import { App, Segmented } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useDemoLoginMutation, useSession, type Role } from '@/entities/session';
import { useMeQuery } from '@/entities/user';
import { errorText, tokenStorage, useConfigQuery } from '@/shared/api';

/** Переключатель роли для показа. */
export const RoleSwitch = ({ block = false }: { block?: boolean }) => {
  const { data: config } = useConfigQuery();
  const { data: me } = useMeQuery();
  const [demoLogin, { isLoading }] = useDemoLoginMutation();
  const { signIn } = useSession();
  const { message } = App.useApp();
  const navigate = useNavigate();

  if (!config?.demo_mode || !me) return null;

  const change = async (role: Role) => {
    if (role === me.role) return;
    // Возвращаемся в тот же аккаунт участника, из которого ушли.
    const saved = role === 'member' ? tokenStorage.getMember() : null;
    const current = tokenStorage.get();
    if (saved) {
      tokenStorage.clearMember();
      signIn(saved);
    } else {
      const result = await demoLogin(role);
      if (!result.data) {
        message.error(errorText(result.error));
        return;
      }
      if (role === 'organizer' && current) tokenStorage.setMember(current);
      signIn(result.data);
    }
    navigate(role === 'organizer' ? '/studio' : '/');
  };

  return (
    <Segmented<Role>
      block={block}
      disabled={isLoading}
      value={me.role}
      onChange={change}
      options={[
        { label: 'Участник', value: 'member' },
        { label: 'СМУС', value: 'organizer' },
      ]}
    />
  );
};
