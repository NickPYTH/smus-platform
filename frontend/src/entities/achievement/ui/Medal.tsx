import {
  CompassFilled,
  EditFilled,
  ExperimentFilled,
  FireFilled,
  FlagFilled,
  HeartFilled,
  MessageFilled,
  RocketFilled,
  StarFilled,
  ThunderboltFilled,
  TrophyFilled,
} from '@ant-design/icons';
import { useId, type ComponentType } from 'react';
import type { Tier } from '../api/achievementApi';

const icons: Record<string, ComponentType> = {
  flag: FlagFilled,
  message: MessageFilled,
  star: StarFilled,
  edit: EditFilled,
  fire: FireFilled,
  experiment: ExperimentFilled,
  thunder: ThunderboltFilled,
  heart: HeartFilled,
  compass: CompassFilled,
  trophy: TrophyFilled,
  rocket: RocketFilled,
};

const PersonIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <circle cx="12" cy="7.6" r="4.6" />
    <path d="M3.4 21a8.6 8.6 0 0 1 17.2 0Z" />
  </svg>
);

const metals: Record<Tier | 'locked', [string, string, string]> = {
  bronze: ['#F3B48A', '#B86A38', '#5E2E10'],
  silver: ['#EEF2F8', '#A4AFC3', '#3B4660'],
  gold: ['#FFE48A', '#E3A008', '#6B4700'],
  locked: ['#EEF0F5', '#DDE1EA', '#98A1B3'],
};

type Props = { icon: string; tier: Tier; locked?: boolean; size?: number };

export const Medal = ({ icon, tier, locked = false, size = 72 }: Props) => {
  const id = useId();
  const [light, dark, ink] = metals[locked ? 'locked' : tier];
  const Icon = icons[icon] ?? PersonIcon;
  const hexagon = 'M40 4 69 20.5a6 6 0 0 1 3 5.2v28.6a6 6 0 0 1-3 5.2L43 74.8a6 6 0 0 1-6 0L11 59.5a6 6 0 0 1-3-5.2V25.7a6 6 0 0 1 3-5.2L37 5.2a6 6 0 0 1 6 0Z';
  return (
    <span className="medal" style={{ width: size, height: size, color: ink, fontSize: size * 0.36 }}>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        </defs>
        <path d={hexagon} fill={`url(#${id})`} />
        <path d={hexagon} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2.5" transform="translate(6.8 6.8) scale(.83)" />
      </svg>
      <span className="medal__icon">
        <Icon />
      </span>
    </span>
  );
};
