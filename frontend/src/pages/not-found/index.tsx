import { Button } from 'antd';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/shared/ui';

export const NotFoundPage = () => (
  <EmptyState
    title="Такой страницы нет"
    text="Возможно, ссылка устарела."
    action={
      <Link to="/">
        <Button type="primary">На главную</Button>
      </Link>
    }
  />
);
