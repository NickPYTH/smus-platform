import type { EventItem } from '@/entities/event/@x/assistant';
import { baseApi } from '@/shared/api';

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  events: EventItem[];
}

export interface Chat {
  mode: 'llm' | 'builtin';
  messages: ChatMessage[];
}

const assistantApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Карточки событий в ответах показывают статус записи, поэтому чат зависит и от событий.
    chat: build.query<Chat, void>({ query: () => 'assistant/', providesTags: ['Chat', 'Event'] }),
    ask: build.mutation<ChatMessage[], string>({
      query: (text) => ({ url: 'assistant/', method: 'POST', body: { text } }),
      onQueryStarted: async (text, { dispatch, queryFulfilled }) => {
        const draft: ChatMessage = {
          id: -Date.now(),
          role: 'user',
          content: text,
          created_at: new Date().toISOString(),
          events: [],
        };
        const patch = dispatch(
          assistantApi.util.updateQueryData('chat', undefined, (chat) => {
            chat.messages.push(draft);
          }),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            assistantApi.util.updateQueryData('chat', undefined, (chat) => {
              const known = new Set(data.map((message) => message.id));
              chat.messages = chat.messages.filter(
                (message) => message.id !== draft.id && !known.has(message.id),
              );
              chat.messages.push(...data);
            }),
          );
        } catch {
          patch.undo();
        }
      },
    }),
    clearChat: build.mutation<void, void>({
      query: () => ({ url: 'assistant/', method: 'DELETE' }),
      invalidatesTags: ['Chat'],
    }),
  }),
});

export const { useChatQuery, useAskMutation, useClearChatMutation } = assistantApi;
