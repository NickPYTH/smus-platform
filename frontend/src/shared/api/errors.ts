type ApiError = { status?: number | string; data?: unknown };

const first = (value: unknown): string | null => {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return first(value[0]);
  return null;
};

const dataOf = (error: unknown) => (error as ApiError | undefined)?.data;

/** Текст ошибки для человека. */
export const errorText = (error: unknown, fallback = 'Не получилось. Попробуйте ещё раз.') => {
  const { status } = (error ?? {}) as ApiError;
  if (status === 'FETCH_ERROR') return 'Нет связи с сервером. Проверьте подключение.';
  const data = dataOf(error);
  if (data && typeof data === 'object') {
    for (const value of Object.values(data)) {
      const text = first(value);
      if (text) return text;
    }
  }
  return fallback;
};

/** Ошибки полей в формате формы Ant Design. */
export const fieldErrors = (error: unknown, fields: readonly string[]) => {
  const data = dataOf(error);
  if (!data || typeof data !== 'object') return [];
  return Object.entries(data)
    .filter(([name]) => fields.includes(name))
    .map(([name, value]) => ({ name, errors: [first(value) ?? 'Проверьте поле'] }));
};
