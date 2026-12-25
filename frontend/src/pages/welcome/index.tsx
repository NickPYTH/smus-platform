import { Segmented } from 'antd';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useIsAuthorized } from '@/entities/session';
import { DemoEntry, LoginForm, RegisterForm } from '@/features/auth';
import { Logo } from '@/shared/ui';

type Tab = 'register' | 'login';

export const WelcomePage = () => {
  const authorized = useIsAuthorized();
  const [tab, setTab] = useState<Tab>('register');

  if (authorized) return <Navigate to="/" replace />;

  return (
    <div className="welcome">
      <section className="welcome__art">
        <Logo light />
        <div className="welcome__text">
          <h1>
            Молодёжь
            <br />
            компании
            <br />
            <span>в одном месте</span>
          </h1>
          <p>
            События, знакомства и первые шаги в коллективе. За участие — баллы, уровни и место в рейтинге.
          </p>
        </div>
        <svg className="welcome__figure" viewBox="0 0 520 360" aria-hidden="true">
          <circle cx="360" cy="170" r="150" fill="#1B36C9" />
          <g fill="none" stroke="#7F95FF" strokeWidth="3">
            <ellipse cx="360" cy="170" rx="200" ry="70" transform="rotate(-20 360 170)" />
            <ellipse cx="360" cy="170" rx="200" ry="70" transform="rotate(40 360 170)" />
          </g>
          <circle cx="360" cy="170" r="46" fill="#D6F24B" />
          <circle cx="168" cy="236" r="14" fill="#fff" />
          <circle cx="520" cy="60" r="10" fill="#D6F24B" />
          <g>
            <rect x="40" y="40" width="190" height="74" rx="18" fill="#fff" />
            <circle cx="76" cy="77" r="20" fill="#6A4DF5" />
            <rect x="108" y="62" width="96" height="10" rx="5" fill="#101828" />
            <rect x="108" y="82" width="70" height="8" rx="4" fill="#C9D2FF" />
          </g>
          <g>
            <rect x="250" y="262" width="220" height="74" rx="18" fill="#101828" />
            <rect x="272" y="284" width="120" height="10" rx="5" fill="#fff" />
            <rect x="272" y="304" width="80" height="8" rx="4" fill="#5B6577" />
            <rect x="404" y="284" width="46" height="30" rx="10" fill="#D6F24B" />
            <text x="427" y="305" textAnchor="middle" fontSize="15" fontWeight="700" fill="#101828">
              +80
            </text>
          </g>
        </svg>
        <ul className="welcome__facts">
          <li>
            <b>5</b> направлений
          </li>
          <li>
            <b>12</b> достижений
          </li>
          <li>
            <b>AI</b> подберёт событие
          </li>
        </ul>
      </section>

      <section className="welcome__form">
        <div className="welcome__card">
          <Segmented<Tab>
            block
            size="large"
            value={tab}
            onChange={setTab}
            options={[
              { label: 'Регистрация', value: 'register' },
              { label: 'Вход', value: 'login' },
            ]}
          />
          <h2>{tab === 'register' ? 'Присоединиться к СМУС' : 'С возвращением'}</h2>
          {tab === 'register' ? <RegisterForm /> : <LoginForm />}
          <p className="welcome__legal">
            Регистрируясь, вы принимаете <a href="/terms">пользовательское соглашение</a> и{' '}
            <a href="/privacy">политику конфиденциальности</a>.
          </p>
          <DemoEntry />
        </div>
      </section>
    </div>
  );
};
