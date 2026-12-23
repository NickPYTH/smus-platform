import { Segmented, Select } from 'antd';
import { useState } from 'react';
import { useBranchRatingQuery, useRatingQuery, type RatingPeriod } from '@/entities/rating';
import { useMeQuery } from '@/entities/user';
import { RatingTable } from '@/widgets/rating-table';
import { useBranchesQuery } from '@/shared/api';
import { ErrorState, PageHeader, PanelSkeleton } from '@/shared/ui';

type View = 'people' | 'branches';

export const RatingPage = () => {
  const [period, setPeriod] = useState<RatingPeriod>('all');
  const [view, setView] = useState<View>('people');
  const [branch, setBranch] = useState<number | undefined>();
  const { data: me } = useMeQuery();
  const { data: branches } = useBranchesQuery();
  const rating = useRatingQuery({ period, branch }, { skip: view !== 'people' });
  const branchRating = useBranchRatingQuery(period, { skip: view !== 'branches' });
  const showChange = period === 'all' && !branch;
  const meOutside = rating.data?.me && !rating.data.rows.some((row) => row.user.id === me?.id);

  return (
    <>
      <PageHeader title="Рейтинг" text="Баллы за посещения, отзывы и достижения. Обновляется сразу." />
      <div className="toolbar">
        <Segmented<View>
          value={view}
          onChange={setView}
          options={[
            { label: 'Участники', value: 'people' },
            { label: 'Филиалы', value: 'branches' },
          ]}
        />
        <Segmented<RatingPeriod>
          value={period}
          onChange={setPeriod}
          options={[
            { label: 'Месяц', value: 'month' },
            { label: 'Полгода', value: 'half' },
            { label: 'Всё время', value: 'all' },
          ]}
        />
        {view === 'people' && (
          <Select
            allowClear
            placeholder="Все филиалы"
            value={branch}
            onChange={setBranch}
            style={{ minWidth: 200 }}
            options={branches?.map((item) => ({ value: item.id, label: item.name }))}
          />
        )}
      </div>

      {view === 'people' ? (
        rating.isLoading ? (
          <PanelSkeleton rows={10} />
        ) : rating.error || !rating.data ? (
          <ErrorState error={rating.error} onRetry={rating.refetch} />
        ) : (
          <div className="panel">
            {showChange && <p className="muted">Стрелки — изменение места за неделю.</p>}
            <RatingTable rows={rating.data.rows} meId={me?.id} showChange={showChange} />
            {meOutside && rating.data.me && (
              <>
                <p className="muted" style={{ marginTop: 16 }}>
                  Ваше место
                </p>
                <RatingTable rows={[rating.data.me]} meId={me?.id} showChange={showChange} />
              </>
            )}
          </div>
        )
      ) : branchRating.isLoading ? (
        <PanelSkeleton />
      ) : branchRating.error || !branchRating.data ? (
        <ErrorState error={branchRating.error} onRetry={branchRating.refetch} />
      ) : (
        <div className="panel">
          <p className="muted">Филиалы сравниваются по среднему баллу участника, чтобы размер не решал.</p>
          <ol className="branch-rating">
            {branchRating.data.map((row, index) => {
              const max = branchRating.data![0].average || 1;
              return (
                <li key={row.id} className={row.id === me?.branch?.id ? 'is-me' : ''}>
                  <span className="rating__rank">{index + 1}</span>
                  <div>
                    <b>{row.name}</b>
                    <small>
                      {row.city} · {row.members} участников
                    </small>
                    <div className="branch-rating__bar">
                      <i style={{ width: `${(row.average / max) * 100}%` }} />
                    </div>
                  </div>
                  <strong>{row.average}</strong>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </>
  );
};
