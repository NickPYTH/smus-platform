import { baseApi } from './baseApi';
import type { Branch, Category } from './types';

export interface NewsItem {
  id: number;
  title: string;
  text: string;
  published_at: string;
}

const dictionariesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    config: build.query<{ demo_mode: boolean }, void>({ query: () => 'config/' }),
    branches: build.query<Branch[], void>({ query: () => 'branches/' }),
    categories: build.query<Category[], void>({ query: () => 'categories/' }),
    news: build.query<NewsItem[], void>({ query: () => 'news/' }),
  }),
});

export const { useConfigQuery, useBranchesQuery, useCategoriesQuery, useNewsQuery } =
  dictionariesApi;
