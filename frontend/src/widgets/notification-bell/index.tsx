import {
  BellOutlined,
  CalendarOutlined,
  InfoCircleOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { Badge, Button, Drawer, Empty } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useNotificationsQuery,
  useReadAllMutation,
  type NotificationItem,
} from '@/entities/notification';
import { fromNow } from '@/shared/lib';

const icons = {
  event: <CalendarOutlined />,
  achievement: <TrophyOutlined />,
  system: <InfoCircleOutlined />,
};

export const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  // Уведомления приходят из фоновых задач, поэтому список обновляется сам.
  const { data } = useNotificationsQuery(undefined, { pollingInterval: 10000 });
  const [readAll] = useReadAllMutation();
  const navigate = useNavigate();

  const show = () => {
    setOpen(true);
    if (data?.unread) readAll();
  };

  const follow = (item: NotificationItem) => {
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <>
      <Badge count={data?.unread ?? 0} size="small" offset={[-4, 4]}>
        <Button type="text" shape="circle" icon={<BellOutlined style={{ fontSize: 20 }} />} aria-label="Уведомления" onClick={show} />
      </Badge>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Уведомления"
        size={400}
        styles={{ body: { padding: 0 } }}
      >
        {!data?.items.length ? (
          <Empty description="Пока тихо" style={{ marginTop: 64 }} />
        ) : (
          <ul className="notifications">
            {data.items.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => follow(item)} className={item.is_read ? '' : 'is-new'}>
                  <span className={`notifications__icon notifications__icon--${item.kind}`}>{icons[item.kind]}</span>
                  <span>
                    <b>{item.title}</b>
                    {item.text && <span>{item.text}</span>}
                    <small>{fromNow(item.created_at)}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Drawer>
    </>
  );
};
