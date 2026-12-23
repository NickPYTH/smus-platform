export type CategorySlug = 'science' | 'learning' | 'sport' | 'volunteer' | 'culture';

export interface Category {
  id: number;
  slug: CategorySlug;
  name: string;
  color: string;
}

export interface Branch {
  id: number;
  name: string;
  city: string;
}

export interface UserBrief {
  id: number;
  name: string;
  nickname: string;
  avatar: string | null;
  branch_name: string | null;
  position: string;
}

export interface Level {
  number: number;
  title: string;
  floor: number;
  next_title: string | null;
  next_points: number | null;
  progress: number;
}
