import { baseApi, type Branch, type Category, type CategorySlug, type UserBrief } from '@/shared/api';

export type RegistrationStatus = 'going' | 'waitlist' | 'attended' | 'missed';

export interface EventItem {
  id: number;
  title: string;
  summary: string;
  description: string;
  program: { time: string; title: string }[];
  cover: string | null;
  category: Category;
  branch: Branch | null;
  format: 'offline' | 'online';
  location: string;
  starts_at: string;
  ends_at: string;
  capacity: number | null;
  points: number;
  seats_taken: number;
  waitlist_count: number;
  rating: number | null;
  my_status: RegistrationStatus | null;
  is_past: boolean;
}

export interface EventFilters {
  period?: 'upcoming' | 'past' | 'all';
  category?: CategorySlug;
  search?: string;
  mine?: 1;
}

export interface Review {
  id: number;
  user: UserBrief;
  rating: number;
  text: string;
  created_at: string;
}

export interface Participant {
  id: number;
  user: UserBrief;
  status: RegistrationStatus;
  created_at: string;
}

const eventApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    events: build.query<EventItem[], EventFilters>({
      query: (params) => ({ url: 'events/', params }),
      providesTags: ['Event'],
    }),
    event: build.query<EventItem, number>({
      query: (id) => `events/${id}/`,
      providesTags: ['Event'],
    }),
    saveEvent: build.mutation<EventItem, { id?: number; body: FormData }>({
      query: ({ id, body }) => ({
        url: id ? `events/${id}/` : 'events/',
        method: id ? 'PATCH' : 'POST',
        body,
      }),
      invalidatesTags: ['Event', 'Participants', 'Stats'],
    }),
    deleteEvent: build.mutation<void, number>({
      query: (id) => ({ url: `events/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Event', 'Stats'],
    }),
    registerForEvent: build.mutation<EventItem, number>({
      query: (id) => ({ url: `events/${id}/register/`, method: 'POST' }),
      invalidatesTags: ['Event', 'Stats'],
    }),
    cancelRegistration: build.mutation<EventItem, number>({
      query: (id) => ({ url: `events/${id}/cancel/`, method: 'POST' }),
      invalidatesTags: ['Event', 'Stats'],
    }),
    reviews: build.query<Review[], number>({
      query: (id) => `events/${id}/reviews/`,
      providesTags: ['Review'],
    }),
    leaveReview: build.mutation<Review, { id: number; rating: number; text: string }>({
      query: ({ id, ...body }) => ({ url: `events/${id}/reviews/`, method: 'POST', body }),
      invalidatesTags: ['Review', 'Event', 'Me', 'Points', 'Rating', 'Achievement'],
    }),
    participants: build.query<Participant[], number>({
      query: (id) => `events/${id}/participants/`,
      providesTags: ['Participants'],
    }),
    markAttendance: build.mutation<
      { updated: number },
      { id: number; registration_ids: number[]; status: RegistrationStatus }
    >({
      query: ({ id, ...body }) => ({ url: `events/${id}/attendance/`, method: 'POST', body }),
      invalidatesTags: ['Participants', 'Event', 'Stats', 'Rating'],
    }),
  }),
});

export const {
  useEventsQuery,
  useEventQuery,
  useSaveEventMutation,
  useDeleteEventMutation,
  useRegisterForEventMutation,
  useCancelRegistrationMutation,
  useReviewsQuery,
  useLeaveReviewMutation,
  useParticipantsQuery,
  useMarkAttendanceMutation,
} = eventApi;
