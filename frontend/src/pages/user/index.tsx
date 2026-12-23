import { Button, Skeleton } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { Medal } from '@/entities/achievement';
import { useProfileQuery } from '@/entities/user';
import { plural } from '@/shared/lib';
import { Avatar, ErrorState } from '@/shared/ui';

export const UserPage = () => {
  const id = Number(useParams().id);
  const query = useProfileQuery(id);
  const navigate = useNavigate();
  const user = query.data;

  if (query.isLoading) return <Skeleton active avatar paragraph={{ rows: 6 }} />;
  if (!user) return <ErrorState error={query.error} onRetry={query.refetch} />;

  return (
    <>
      <Button type="text" onClick={() => navigate(-1)} className="back">
        ← Назад
      </Button>
      <section className="panel public-profile">
        <Avatar name={user.name} src={user.avatar} size={104} />
        <div>
          <h1>{user.name}</h1>
          <p className="muted">
            @{user.nickname}
            {user.position && ` · ${user.position}`}
            {user.branch_name && ` · ${user.branch_name}`}
          </p>
          {user.about && <p>{user.about}</p>}
          {user.interests.length > 0 && (
            <div className="chips chips--static">
              {user.interests.map((category) => (
                <span key={category.id} style={{ color: category.color }}>
                  <i style={{ background: category.color }} />
                  {category.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <dl className="public-profile__stats">
          <div>
            <dt>Баллы</dt>
            <dd>{user.points}</dd>
          </div>
          <div>
            <dt>Уровень</dt>
            <dd>{user.level.title}</dd>
          </div>
          <div>
            <dt>Место</dt>
            <dd>{user.rank ?? '—'}</dd>
          </div>
          <div>
            <dt>Посещено</dt>
            <dd>{user.attended}</dd>
          </div>
        </dl>
      </section>
      <section className="panel">
        <div className="panel__head">
          <h2>Достижения</h2>
          <span className="muted">{plural(user.achievements.length, ['достижение', 'достижения', 'достижений'])}</span>
        </div>
        {user.achievements.length ? (
          <ul className="medal-row">
            {user.achievements.map(({ achievement }) => (
              <li key={achievement.id} title={achievement.description}>
                <Medal icon={achievement.icon} tier={achievement.tier} size={60} />
                <small>{achievement.title}</small>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Пока нет достижений.</p>
        )}
      </section>
    </>
  );
};
