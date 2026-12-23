import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);
dayjs.locale('ru');

/** plural(5, ['балл', 'балла', 'баллов']) -> «5 баллов» */
export const plural = (value: number, forms: [string, string, string]) => {
  const tens = Math.abs(value) % 100;
  const ones = tens % 10;
  const form =
    tens > 10 && tens < 20 ? forms[2] : ones === 1 ? forms[0] : ones > 1 && ones < 5 ? forms[1] : forms[2];
  return `${value.toLocaleString('ru-RU')} ${form}`;
};

export const pointsText = (value: number) => plural(value, ['балл', 'балла', 'баллов']);

export const formatDay = (date: string) => dayjs(date).format('D MMMM');
export const formatTime = (date: string) => dayjs(date).format('HH:mm');
export const formatFull = (date: string) => dayjs(date).format('dddd, D MMMM, HH:mm');
export const fromNow = (date: string) => dayjs(date).fromNow();

export const formatDayTime = (date: string) => {
  const days = dayjs(date).startOf('day').diff(dayjs().startOf('day'), 'day');
  const time = formatTime(date);
  if (days === 0) return `Сегодня, ${time}`;
  if (days === 1) return `Завтра, ${time}`;
  if (days === -1) return `Вчера, ${time}`;
  return dayjs(date).format('dd, D MMMM, HH:mm');
};

/** «через 2 дня» по календарю, а не по часам. */
export const daysUntil = (date: string) => {
  const days = dayjs(date).startOf('day').diff(dayjs().startOf('day'), 'day');
  if (days <= 0) return 'сегодня';
  if (days === 1) return 'завтра';
  return `через ${plural(days, ['день', 'дня', 'дней'])}`;
};
