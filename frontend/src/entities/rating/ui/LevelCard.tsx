import type { ReactNode } from 'react';
import type { Level } from '@/shared/api';
import { pointsText } from '@/shared/lib';

type Props = { points: number; level: Level; rank?: number | null; children?: ReactNode };

export const LevelCard = ({ points, level, rank, children }: Props) => (
  <section className="level-card">
    <div className="level-card__top">
      <div>
        <strong className="level-card__points">{points.toLocaleString('ru-RU')}</strong>
        <span>{pointsText(points).replace(/^[\d\s\u00a0]+/, '')}</span>
      </div>
      {rank && (
        <div className="level-card__rank">
          <strong>{rank}</strong>
          <span>место</span>
        </div>
      )}
    </div>
    <div className="level-card__name">
      <b>{level.title}</b>
      <span>уровень {level.number}</span>
    </div>
    <div
      className="level-card__bar"
      role="progressbar"
      aria-label="Прогресс до следующего уровня"
      aria-valuenow={level.progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <i style={{ width: `${Math.max(level.progress, 3)}%` }} />
    </div>
    <p>
      {level.next_points
        ? `Ещё ${pointsText(level.next_points - points)} до уровня «${level.next_title}»`
        : 'Это высший уровень'}
    </p>
    {children}
  </section>
);
