import { baseApi, type UserBrief } from '@/shared/api';

export type RatingPeriod = 'month' | 'half' | 'all';

export interface RatingRow {
  rank: number;
  user: UserBrief;
  points: number;
  level: string | null;
  change: number | null;
}

export interface BranchRow {
  id: number;
  name: string;
  city: string;
  members: number;
  average: number;
}

const ratingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    rating: build.query<
      { rows: RatingRow[]; me: RatingRow | null; total: number },
      { period: RatingPeriod; branch?: number }
    >({
      query: (params) => ({ url: 'rating/', params }),
      providesTags: ['Rating'],
    }),
    branchRating: build.query<BranchRow[], RatingPeriod>({
      query: (period) => ({ url: 'rating/branches/', params: { period } }),
      providesTags: ['Rating'],
    }),
  }),
});

export const { useRatingQuery, useBranchRatingQuery } = ratingApi;
