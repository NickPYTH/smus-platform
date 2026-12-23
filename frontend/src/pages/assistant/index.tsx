import { DeleteOutlined, SendOutlined } from '@ant-design/icons';
import { App, Button, Input, Tooltip } from 'antd';
import { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import { useAskMutation, useChatQuery, useClearChatMutation } from '@/entities/assistant';
import { EventRow } from '@/entities/event';
import { RegisterButton } from '@/features/register-for-event';
import { errorText } from '@/shared/api';
import { ErrorState, PageHeader, PanelSkeleton } from '@/shared/ui';

const suggestions = [
  'Что посоветуешь?',
  'Что будет на этой неделе?',
  'Есть что-нибудь спортивное?',
  'Куда я записан?',
  'Сколько у меня баллов?',
];

export const AssistantPage = () => {
  const chat = useChatQuery();
  const [ask, { isLoading: thinking }] = useAskMutation();
  const [clear] = useClearChatMutation();
  const [text, setText] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const { message } = App.useApp();
  const messages = chat.data?.messages ?? [];

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, thinking]);

  const send = async (question: string) => {
    const value = question.trim();
    if (!value || thinking) return;
    setText('');
    const result = await ask(value);
    if (result.error) {
      setText(value);
      message.error(errorText(result.error));
    }
  };

  const llm = chat.data?.mode === 'llm';

  return (
    <div className="chat-page">
      <PageHeader
        title="Консультант"
        text="Поможет выбрать событие, расскажет о программе и ваших баллах"
        extra={
          messages.length > 0 && (
            <Button icon={<DeleteOutlined />} onClick={() => clear()}>
              Очистить
            </Button>
          )
        }
      />
      <div className={`mode-note mode-note--${llm ? 'llm' : 'builtin'}`}>
        <i />
        {llm ? (
          <span>Отвечает языковая модель. Записывает на событие только человек — кнопкой на карточке.</span>
        ) : (
          <Tooltip title="Чтобы подключить модель, укажите LLM_BASE_URL, LLM_API_KEY и LLM_MODEL в файле .env">
            <span>
              Языковая модель не подключена: отвечает встроенный консультант на правилах. Он понимает вопросы о
              событиях, датах, записях и баллах.
            </span>
          </Tooltip>
        )}
      </div>

      <div className="chat">
        {chat.isLoading ? (
          <PanelSkeleton rows={4} />
        ) : chat.error ? (
          <ErrorState error={chat.error} onRetry={chat.refetch} />
        ) : (
          <>
            {messages.length === 0 && (
              <div className="chat__hello">
                <h2>Привет! С чего начнём?</h2>
                <p>Спросите своими словами или выберите вопрос:</p>
              </div>
            )}
            {messages.map((item) => (
              <div key={item.id} className={`bubble bubble--${item.role}`}>
                <Markdown>{item.content}</Markdown>
                {item.events.length > 0 && (
                  <div className="bubble__events">
                    {item.events.map((event) => (
                      <EventRow
                        key={event.id}
                        event={event}
                        action={!event.is_past ? <RegisterButton event={event} size="small" /> : undefined}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
            {thinking && (
              <div className="bubble bubble--assistant bubble--typing" aria-label="Консультант печатает">
                <i />
                <i />
                <i />
              </div>
            )}
            <div ref={bottom} />
          </>
        )}
      </div>

      <div className="chat__bottom">
        <div className="chat__suggestions">
          {suggestions.map((item) => (
            <button key={item} type="button" disabled={thinking} onClick={() => send(item)}>
              {item}
            </button>
          ))}
        </div>
        <form
          className="chat__form"
          onSubmit={(event) => {
            event.preventDefault();
            send(text);
          }}
        >
          <Input
            size="large"
            value={text}
            maxLength={500}
            placeholder="Например: что интересного в январе?"
            onChange={(event) => setText(event.target.value)}
          />
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            icon={<SendOutlined />}
            loading={thinking}
            disabled={!text.trim()}
            aria-label="Отправить"
          />
        </form>
      </div>
    </div>
  );
};
