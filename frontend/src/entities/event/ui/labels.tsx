import type { Category } from '@/shared/api';
import { plural } from '@/shared/lib';
import type { EventItem, RegistrationStatus } from '../api/eventApi';

export const statusLabels: Record<RegistrationStatus, string> = {
  going: 'Вы записаны',
  waitlist: 'В листе ожидания',
  attended: 'Вы были',
  missed: 'Не были',
};

export const seatsText = (event: EventItem) => {
  if (event.capacity === null) return 'Без ограничений';
  const left = event.capacity - event.seats_taken;
  if (left <= 0) return 'Мест нет';
  return left <= 10
    ? `Осталось ${plural(left, ['место', 'места', 'мест'])}`
    : `Свободно ${left} из ${event.capacity}`;
};

export const CategoryTag = ({ category }: { category: Category }) => (
  <span className="category-tag" style={{ color: category.color }}>
    {category.name}
  </span>
);
