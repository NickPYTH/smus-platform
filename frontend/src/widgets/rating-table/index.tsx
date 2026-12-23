import { CaretDownFilled, CaretUpFilled } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { RatingRow } from '@/entities/rating';
import { Avatar } from '@/shared/ui';

const Change = ({ value }: { value: number | null }) => {
  if (!value) return <span className="change">—</span>;
  return value > 0 ? (
    <span className="change change--up">
      <CaretUpFilled /> {value}
    </span>
  ) : (
    <span className="change change--down">
      <CaretDownFilled /> {-value}
    </span>
  );
};

type Props = { rows: RatingRow[]; meId?: number; showChange: boolean };

export const RatingTable = ({ rows, meId, showChange }: Props) => (
  <ol className="rating">
    {rows.map((row) => (
      <li key={row.user.id} className={row.user.id === meId ? 'is-me' : ''}>
        <span className={`rating__rank${row.rank <= 3 ? ` rating__rank--${row.rank}` : ''}`}>{row.rank}</span>
        <Link to={`/users/${row.user.id}`} className="rating__user">
          <Avatar name={row.user.name} src={row.user.avatar} size={40} />
          <span>
            <b>
              {row.user.name}
              {row.user.id === meId && <em>вы</em>}
            </b>
            <small>{[row.user.branch_name, row.level].filter(Boolean).join(' · ')}</small>
          </span>
        </Link>
        {showChange && <Change value={row.change} />}
        <strong className="rating__points">{row.points.toLocaleString('ru-RU')}</strong>
      </li>
    ))}
  </ol>
);
