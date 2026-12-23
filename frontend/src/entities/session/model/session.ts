import { createSlice } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { baseApi, sessionExpired, tokenStorage, type Tokens } from '@/shared/api';

export type Role = 'member' | 'organizer';

export interface RegisterData {
  email: string;
  name: string;
  nickname: string;
  phone: string;
  password: string;
}

const sessionSlice = createSlice({
  name: 'session',
  initialState: { isAuthorized: Boolean(tokenStorage.get()) },
  reducers: {
    signedIn: (state) => {
      state.isAuthorized = true;
    },
    signedOut: (state) => {
      state.isAuthorized = false;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionExpired, (state) => {
      tokenStorage.clear();
      state.isAuthorized = false;
    });
  },
});

export const sessionReducer = sessionSlice.reducer;

const sessionApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    register: build.mutation<Tokens, RegisterData>({
      query: (body) => ({ url: 'auth/register/', method: 'POST', body }),
    }),
    login: build.mutation<Tokens, { email: string; password: string }>({
      query: (body) => ({ url: 'auth/login/', method: 'POST', body }),
    }),
    demoLogin: build.mutation<Tokens, Role>({
      query: (role) => ({ url: 'auth/demo/', method: 'POST', body: { role } }),
    }),
    resetDemo: build.mutation<void, void>({
      query: () => ({ url: 'demo/reset/', method: 'POST' }),
    }),
  }),
});

export const { useRegisterMutation, useLoginMutation, useDemoLoginMutation, useResetDemoMutation } =
  sessionApi;

export const useIsAuthorized = () =>
  useSelector((state: { session: { isAuthorized: boolean } }) => state.session.isAuthorized);

/** Вход и выход. Кэш запросов сбрасывается, чтобы данные разных людей не смешались. */
export const useSession = () => {
  const dispatch = useDispatch();
  return {
    signIn: (tokens: Tokens) => {
      tokenStorage.set(tokens);
      dispatch(baseApi.util.resetApiState());
      dispatch(sessionSlice.actions.signedIn());
    },
    signOut: () => {
      tokenStorage.clear();
      tokenStorage.clearMember();
      dispatch(sessionSlice.actions.signedOut());
      dispatch(baseApi.util.resetApiState());
    },
  };
};
