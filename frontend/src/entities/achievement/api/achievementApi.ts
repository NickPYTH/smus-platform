import { baseApi } from '@/shared/api';

export type Tier = 'bronze' | 'silver' | 'gold';

export interface Achievement {
  id: number;
  code: string;
  title: string;
  description: string;
  icon: string;
  tier: Tier;
  threshold: number;
  bonus: number;
  owners: number;
  earned_at: string | null;
  progress: number;
}

const achievementApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    achievements: build.query<Achievement[], void>({
      query: () => 'achievements/',
      providesTags: ['Achievement'],
    }),
  }),
});

export const { useAchievementsQuery } = achievementApi;
