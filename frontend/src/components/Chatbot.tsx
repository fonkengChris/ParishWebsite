import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { chatAPI } from '../services/api';
import type { ChatMessage, ChatSource } from '../types';
import { focusRing } from './ui/styles';

interface ChatUiMessage extends ChatMessage {
  sources?: ChatSource[];
}

const QUICK_PROMPTS = [
  'When is Mass on Sunday?',
  'What events are coming up?',
  'Share a morning prayer',
  'Latest parish announcement',
];

const WELCOME_MESSAGE =
  'Hello! I can help with Mass times, upcoming events, prayers, sermons, and parish announcements. What would you like to know?';

function createMessage(
  role: ChatMessage['role'],
  content: string,
  sources?: ChatSource[]
): ChatUiMessage {
  return { role, content, sources };
}

function renderMessageContent(content: string, isUser: boolean) {
  const urlPattern = /https?:\/\/[^\s]+/g;
  const parts: Array<string | JSX.Element> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = urlPattern.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }

    parts.push(
      <a
        key={`${match.index}-${match[0]}`}
        href={match[0]}
        target="_blank"
        rel="noopener noreferrer"
        className={`underline underline-offset-2 break-all ${isUser ? 'text-white' : 'text-primary-800'}`}
      >
        {match[0]}
      </a>
    );

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }

  return parts.length > 0 ? parts : content;
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatUiMessage[]>([
    createMessage('assistant', WELCOME_MESSAGE),
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [isOpen, messages, loading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) {
      return;
    }

    setError('');
    setInput('');

    const nextUserMessage = createMessage('user', trimmed);
    const priorMessages = messages.filter(
      (_, index) => !(index === 0 && messages[0]?.role === 'assistant')
    );
    // Send only role/content to the API (drop UI-only fields like sources).
    const history = [...priorMessages, nextUserMessage].map(({ role, content }) => ({
      role,
      content,
    }));

    setMessages((current) => [...current, nextUserMessage]);
    setLoading(true);

    try {
      const response = await chatAPI.sendMessage({
        message: trimmed,
        conversationId,
        history: history.slice(-10),
      });

      if (response.conversationId) {
        setConversationId(response.conversationId);
      }

      setMessages((current) => [
        ...current,
        createMessage('assistant', response.reply, response.sources),
      ]);
    } catch (err) {
      console.error('Chat error:', err);
      setError('Sorry, I could not respond right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const chip = `text-xs font-semibold rounded-lg border border-line bg-white text-ink px-3 py-1.5 shadow-sm hover:border-primary-600 hover:bg-ivory-2/60 transition-colors disabled:opacity-50 ${focusRing}`;

  return (
    <>
      {isOpen && (
        <div
          className="fixed bottom-[calc(9rem+env(safe-area-inset-bottom))] md:bottom-24 right-4 sm:right-6 z-[60] w-[min(100vw-2rem,24rem)] max-h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] md:max-h-[calc(100dvh-8rem)] rounded-2xl border border-line bg-ivory shadow-card-hover flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Parish assistant chat"
        >
          <div className="flex-shrink-0 bg-ink text-ivory px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-500 ring-4 ring-primary-500/25 flex-shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="font-serif text-xl leading-tight">Parish assistant</h2>
                <p className="text-stone-ivory/80 text-xs mt-0.5">Mass times, events, prayers and more</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-stone-ivory hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Close chat"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div className="h-80 min-h-[5rem] overflow-y-auto px-4 py-4 space-y-3 bg-ivory" role="log" aria-live="polite" aria-label="Conversation">
            {messages.map((message, index) => {
              const linkableSources = (message.sources ?? []).filter((source) => source.url);

              return (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className="max-w-[85%] flex flex-col gap-2">
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        message.role === 'user'
                          ? 'bg-primary-600 text-white rounded-br-md shadow-sm'
                          : 'bg-white text-ink border border-line shadow-card rounded-bl-md'
                      }`}
                    >
                      {renderMessageContent(message.content, message.role === 'user')}
                    </div>

                    {message.role === 'assistant' && linkableSources.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {linkableSources.map((source, sourceIndex) => (
                          <a
                            key={`${source.type}-${source.id ?? sourceIndex}`}
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={chip}
                          >
                            {source.label || source.type}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div role="status" className="rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3 shadow-card">
                  <div className="flex items-center gap-2 text-sm text-ink-soft">
                    <span className="inline-block h-4 w-4 animate-spin motion-reduce:animate-none rounded-full border-2 border-primary-200 border-t-primary-600" aria-hidden="true" />
                    Thinking…
                  </div>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="flex-shrink-0 border-t border-line px-4 py-3 bg-white">
            <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Suggested questions">
              {QUICK_PROMPTS.map((prompt) => (
                <button key={prompt} type="button" onClick={() => void sendMessage(prompt)} disabled={loading} className={chip}>
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about Mass, events, prayers…"
                disabled={loading}
                className="flex-1 min-w-0 h-11 rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-soft focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200"
                aria-label="Chat message"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className={`h-11 rounded-lg bg-primary-600 text-white px-4 text-sm font-semibold shadow-sm hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${focusRing}`}
              >
                Send
              </button>
            </form>

            <p className="mt-2.5 text-xs text-ink-soft text-center">
              <Link to="/mass-schedule" className="font-semibold text-primary-800 hover:underline underline-offset-2">Mass schedule</Link>
              {' · '}
              <Link to="/events" className="font-semibold text-primary-800 hover:underline underline-offset-2">Events</Link>
              {' · '}
              <Link to="/prayers" className="font-semibold text-primary-800 hover:underline underline-offset-2">Prayers</Link>
              {' · '}
              <Link to="/sermons" className="font-semibold text-primary-800 hover:underline underline-offset-2">Sermons</Link>
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-4 right-4 sm:right-6 z-[60] w-14 h-14 rounded-full flex items-center justify-center text-white bg-primary-600 ring-4 ring-ivory/70 shadow-card-hover hover:bg-primary-700 motion-safe:transition motion-safe:hover:-translate-y-0.5 ${focusRing}`}
        aria-label={isOpen ? 'Close parish assistant' : 'Open parish assistant'}
      >
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {isOpen ? (
            <path d="M6 6l12 12M18 6 6 18" />
          ) : (
            <path d="M20 11.5a7.5 7.5 0 0 1-11.2 6.5L4 19.5l1.5-4.3A7.5 7.5 0 1 1 20 11.5z" />
          )}
        </svg>
      </button>
    </>
  );
}
