import { Link } from 'react-router-dom';
import type { UserBrief } from '@/shared/api';
import { Avatar } from '@/shared/ui';

export const UserLine = ({ user, size = 40 }: { user: UserBrief; size?: number }) => (
  <Link to={`/users/${user.id}`} className="user-line">
    <Avatar name={user.name} src={user.avatar} size={size} />
    <span>
      <b>{user.name}</b>
      <small>{user.branch_name ?? `@${user.nickname}`}</small>
    </span>
  </Link>
);
