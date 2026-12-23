import type { ReactNode } from 'react';

export const PageHeader = ({
  title,
  text,
  extra,
}: {
  title: ReactNode;
  text?: ReactNode;
  extra?: ReactNode;
}) => (
  <header className="page-header">
    <div>
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </div>
    {extra && <div className="page-header__extra">{extra}</div>}
  </header>
);

export const Panel = ({
  title,
  extra,
  children,
  className = '',
}: {
  title?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <section className={`panel ${className}`}>
    {(title || extra) && (
      <div className="panel__head">
        <h2>{title}</h2>
        {extra}
      </div>
    )}
    {children}
  </section>
);
