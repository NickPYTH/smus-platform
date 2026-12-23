import { baseApi, type Branch, type Category, type Level, type UserBrief } from '@/shared/api';

export interface Me {
  id: number;
  email: string;
  name: string;
  nickname: string;
  phone: string;
  role: 'member' | 'organizer';
  position: string;
  about: string;
  avatar: string | null;
  onboarded: boolean;
  branch: Branch | null;
  interests: Category[];
  points: number;
  level: Level;
  date_joined: string;
}

export interface MeUpdate {
  name?: string;
  nickname?: string;
  phone?: string;
  position?: string;
  about?: string;
  branch_id?: number;
  interest_ids?: number[];
  onboarded?: boolean;
}

export interface PublicProfile extends UserBrief {
  about: string;
  interests: Category[];
  points: number;
  level: Level;
  rank: number | null;
  attended: number;
  achievements: {
    created_at: string;
    achievement: { id: number; title: string; description: string; icon: string; tier: 'bronze' | 'silver' | 'gold' };
  }[];
}

export interface PointRecord {
  id: number;
  amount: number;
  kind: string;
  title: string;
  created_at: string;
}

const userApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    me: build.query<Me, void>({ query: () => 'me/', providesTags: ['Me'] }),
    updateMe: build.mutation<Me, MeUpdate>({
      query: (body) => ({ url: 'me/', method: 'PATCH', body }),
      invalidatesTags: ['Me', 'Profile', 'Points', 'Rating', 'Achievement'],
    }),
    updateAvatar: build.mutation<Me, File>({
      query: (file) => {
        const body = new FormData();
        body.append('avatar', file);
        return { url: 'me/', method: 'PATCH', body };
      },
      invalidatesTags: ['Me', 'Profile', 'Rating'],
    }),
    profile: build.query<PublicProfile, number>({
      query: (id) => `users/${id}/`,
      providesTags: ['Profile'],
    }),
    points: build.query<PointRecord[], void>({ query: () => 'points/', providesTags: ['Points'] }),
  }),
});

export const {
  useMeQuery,
  useUpdateMeMutation,
  useUpdateAvatarMutation,
  useProfileQuery,
  usePointsQuery,
} = userApi;
