import { createAction } from '@reduxjs/toolkit';
import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { tokenStorage, type Tokens } from './tokenStorage';

export const sessionExpired = createAction('session/expired');

const rawQuery = fetchBaseQuery({
  baseUrl: '/api/',
  prepareHeaders: (headers) => {
    const tokens = tokenStorage.get();
    if (tokens) headers.set('Authorization', `Bearer ${tokens.access}`);
    return headers;
  },
});

// Один общий запрос на обновление, даже если одновременно истекли несколько.
let refreshing: Promise<boolean> | null = null;

const queryWithRefresh: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extra,
) => {
  const before = tokenStorage.get();
  const result = await rawQuery(args, api, extra);
  const url = typeof args === 'string' ? args : args.url;
  if (result.error?.status !== 401 || !before || url.startsWith('auth/')) return result;

  const alreadyRenewed = tokenStorage.get()?.access !== before.access;
  if (!alreadyRenewed) {
    refreshing ??= (async () => {
      const response = await rawQuery(
        { url: 'auth/refresh/', method: 'POST', body: { refresh: before.refresh } },
        api,
        extra,
      );
      const data = response.data as Partial<Tokens> | undefined;
      if (!data?.access) return false;
      tokenStorage.set({ access: data.access, refresh: data.refresh ?? before.refresh });
      return true;
    })().finally(() => {
      refreshing = null;
    });
    if (!(await refreshing)) {
      api.dispatch(sessionExpired());
      return result;
    }
  }
  return rawQuery(args, api, extra);
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: queryWithRefresh,
  tagTypes: [
    'Me',
    'Event',
    'Review',
    'Participants',
    'Rating',
    'Achievement',
    'Points',
    'Notification',
    'Chat',
    'Stats',
    'Profile',
  ],
  endpoints: () => ({}),
});
