import { CameraOutlined } from '@ant-design/icons';
import { App, Upload } from 'antd';
import { usePointsQuery, useMeQuery, useUpdateAvatarMutation } from '@/entities/user';
import { ProfileForm } from '@/features/edit-profile';
import { errorText } from '@/shared/api';
import { formatDayTime } from '@/shared/lib';
import { Avatar, ErrorState, PageHeader, Panel, PanelSkeleton } from '@/shared/ui';

export const ProfilePage = () => {
  const { data: me } = useMeQuery();
  const points = usePointsQuery(undefined, { skip: me?.role !== 'member' });
  const [upload, { isLoading }] = useUpdateAvatarMutation();
  const { message } = App.useApp();

  if (!me) return <PanelSkeleton />;

  const send = async (file: File) => {
    const result = await upload(file);
    if (result.error) message.error(errorText(result.error, 'Не удалось загрузить фото'));
  };

  return (
    <>
      <PageHeader title="Профиль" />
      <div className="profile-grid">
        <div>
          <Panel>
            <div className="profile-head">
              <Upload
                accept="image/png,image/jpeg,image/webp"
                showUploadList={false}
                disabled={isLoading}
                beforeUpload={(file) => {
                  send(file);
                  return false;
                }}
              >
                <button type="button" className="profile-head__avatar" aria-label="Сменить фото">
                  <Avatar name={me.name} src={me.avatar} size={88} />
                  <span>
                    <CameraOutlined />
                  </span>
                </button>
              </Upload>
              <div>
                <h2>{me.name}</h2>
                <p className="muted">
                  @{me.nickname} · {me.email}
                </p>
              </div>
            </div>
            <ProfileForm />
          </Panel>
        </div>
        {me.role === 'member' && (
          <Panel title="История баллов">
            {points.isLoading ? (
              <PanelSkeleton rows={4} />
            ) : points.error ? (
              <ErrorState error={points.error} onRetry={points.refetch} />
            ) : points.data?.length ? (
              <ul className="points-history">
                {points.data.map((item) => (
                  <li key={item.id}>
                    <span>
                      <b>{item.title}</b>
                      <small>{formatDayTime(item.created_at)}</small>
                    </span>
                    <strong>+{item.amount}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Баллы появятся после первого события.</p>
            )}
          </Panel>
        )}
      </div>
      <p className="profile-legal">
        <a href="/terms">Пользовательское соглашение</a>
        {' · '}
        <a href="/privacy">Политика конфиденциальности</a>
      </p>
    </>
  );
};
