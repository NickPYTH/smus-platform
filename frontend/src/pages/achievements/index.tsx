import { useAchievementsQuery, Medal, type Tier } from '@/entities/achievement';
import { useMeQuery } from '@/entities/user';
import { LevelCard } from '@/entities/rating';
import { formatDay, plural } from '@/shared/lib';
import { ErrorState, PageHeader, PanelSkeleton } from '@/shared/ui';

const tierNames: Record<Tier, string> = { bronze: 'Бронза', silver: 'Серебро', gold: 'Золото' };

export const AchievementsPage = () => {
  const query = useAchievementsQuery();
  const { data: me } = useMeQuery();

  if (query.isLoading) return <PanelSkeleton rows={8} />;
  if (!query.data) return <ErrorState error={query.error} onRetry={query.refetch} />;

  const earned = query.data.filter((item) => item.earned_at).length;

  return (
    <>
      <PageHeader
        title="Достижения"
        text={`Получено ${earned} из ${query.data.length}. За каждое — дополнительные баллы.`}
      />
      {me && me.role === 'member' && (
        <div className="achievements-level">
          <LevelCard points={me.points} level={me.level} />
        </div>
      )}
      <div className="achievement-grid">
        {query.data.map((item) => {
          const done = Boolean(item.earned_at);
          return (
            <article key={item.id} className={`achievement${done ? ' is-done' : ''}`}>
              <Medal icon={item.icon} tier={item.tier} locked={!done} />
              <div className="achievement__body">
                <small className={`tier tier--${item.tier}`}>{tierNames[item.tier]}</small>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                {done ? (
                  <small className="muted">Получено {formatDay(item.earned_at!)} · +{item.bonus}</small>
                ) : (
                  <>
                    <div className="nearest__bar">
                      <i style={{ width: `${(item.progress / item.threshold) * 100}%` }} />
                    </div>
                    <small className="muted">
                      {item.progress} из {item.threshold} · +{item.bonus}
                    </small>
                  </>
                )}
                <small className="muted">{plural(item.owners, ['участник получил', 'участника получили', 'участников получили'])}</small>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
};
