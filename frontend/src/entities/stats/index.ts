import { baseApi } from '@/shared/api';

export interface Stats {
  members: number;
  new_members: number;
  active_members: number;
  upcoming_events: number;
  upcoming_registrations: number;
  attended: number;
  attendance: number | null;
  rating: number | null;
  unmarked_events: number;
  months: { month: string; registered: number; attended: number }[];
  branches: { id: number; name: string; members: number; active: number; attendance: number | null }[];
  categories: { slug: string; name: string; color: string; attended: number }[];
}

const statsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    stats: build.query<Stats, void>({ query: () => 'stats/', providesTags: ['Stats'] }),
  }),
});

export const { useStatsQuery } = statsApi;
