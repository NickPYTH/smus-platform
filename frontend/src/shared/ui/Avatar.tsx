import { Avatar as AntAvatar } from 'antd';

const tones = ['#2447F9', '#6A4DF5', '#0B8F5E', '#C2318B', '#B4490F', '#0B6FB8', '#344054'];

type Props = { name: string; src?: string | null; size?: number };

export const Avatar = ({ name, src, size = 40 }: Props) => {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const tone = tones[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length];
  return (
    <AntAvatar
      size={size}
      src={src || undefined}
      alt={name}
      style={{ background: src ? undefined : tone, fontWeight: 600, fontSize: size * 0.36, flex: 'none' }}
    >
      {initials}
    </AntAvatar>
  );
};
