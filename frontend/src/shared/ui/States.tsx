import { Button, Skeleton } from 'antd';
import type { ReactNode } from 'react';
import { errorText } from '@/shared/api';

export const EmptyState = ({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) => (
  <div className="state">
    <svg viewBox="0 0 120 76" width="120" aria-hidden="true">
      <rect x="12" y="16" width="66" height="50" rx="12" fill="#E1E6FF" transform="rotate(-8 45 41)" />
      <rect x="38" y="12" width="66" height="50" rx="12" fill="#fff" stroke="#C9D2FF" strokeWidth="2" />
      <rect x="50" y="26" width="30" height="6" rx="3" fill="#2447F9" />
      <rect x="50" y="40" width="42" height="5" rx="2.5" fill="#D9DEEA" />
      <circle cx="102" cy="14" r="9" fill="#D6F24B" />
    </svg>
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {action}
  </div>
);

export const ErrorState = ({ error, onRetry }: { error: unknown; onRetry: () => void }) => (
  <div className="state" role="alert">
    <h3>Не удалось загрузить</h3>
    <p>{errorText(error, 'Сервер не ответил. Попробуйте ещё раз.')}</p>
    <Button onClick={onRetry}>Повторить</Button>
  </div>
);

export const CardsSkeleton = ({ count = 3 }: { count?: number }) => (
  <div className="event-grid" aria-busy="true">
    {Array.from({ length: count }, (_, index) => (
      <div className="panel" key={index}>
        <Skeleton active paragraph={{ rows: 5 }} />
      </div>
    ))}
  </div>
);

export const PanelSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="panel" aria-busy="true">
    <Skeleton active paragraph={{ rows }} />
  </div>
);
