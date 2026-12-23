import { baseApi } from '@/shared/api';

export interface NotificationItem {
  id: number;
  kind: 'event' | 'achievement' | 'system';
  title: string;
  text: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

const notificationApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    notifications: build.query<{ unread: number; items: NotificationItem[] }, void>({
      query: () => 'notifications/',
      providesTags: ['Notification'],
    }),
    readAll: build.mutation<void, void>({
      query: () => ({ url: 'notifications/read-all/', method: 'POST' }),
      invalidatesTags: ['Notification'],
    }),
  }),
});

export const { useNotificationsQuery, useReadAllMutation } = notificationApi;
