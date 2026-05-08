import React, { useEffect, useLayoutEffect, useState, useContext, useRef, useMemo } from 'react';
import API from '../api';
import { getApiUrl } from '../api/getApiBaseUrl';
import { AuthContext } from '../components/AuthProvider';
import { ChatContext } from '../components/ChatProvider';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css'; // or any theme
import ChatThemePicker from '../components/ChatThemePicker';
import ChatMobileToolbarMenu from '../components/ChatMobileToolbarMenu';
import ToolbarPortalSelect from '../components/ToolbarPortalSelect';
import { FaMicrochip, FaDownload, FaTrash } from 'react-icons/fa';

const CHAT_THEME_KEY = 'chatTheme';
const CHAT_THEMES = {
  midnight: {
    pageBg: 'bg-[#0B1730]',
    panelBg: 'bg-[#122145]',
    cardBg: 'bg-[#172b57]',
    border: 'border-blue-800/40',
    text: 'text-blue-50',
    mutedText: 'text-blue-200/70',
    inputBg: 'bg-[#122145]',
    inputGradient: 'from-[#0B1730] via-[#0B1730]',
    userBubble: 'bg-[#172b57] border border-blue-800/30 text-blue-50',
    assistantProse: 'text-blue-50/95 prose-headings:text-blue-50',
    dropdownHover: 'hover:bg-white/10',
    dropdownShadow: 'shadow-xl shadow-black/40',
    accentButton: 'bg-sky-400 text-[#0B1730] font-medium hover:bg-sky-300',
    accentDisabled: 'bg-[#172b57]/80 text-blue-200/40 cursor-not-allowed',
    mutedSurface: 'bg-white/10 hover:bg-white/15 text-blue-50 border border-blue-800/30',
    dangerSurface: 'bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30',
    popupOverlay: 'bg-[#0B1730]/70',
    popupCard: 'bg-[#122145] border-blue-800/40',
    popupHeading: 'text-blue-50',
    popupText: 'text-blue-200/90',
    popupPrimary: 'bg-sky-400 text-[#0B1730] font-medium hover:bg-sky-300',
    editTextarea: 'bg-[#0B1730] border-blue-800/40 text-blue-50',
    editCancel: 'border-blue-800/40 text-blue-200 hover:bg-white/10',
    scrollFab: 'bg-sky-400 text-[#0B1730] hover:bg-sky-300 shadow-lg',
    assistantMeta: 'text-blue-200/70',
    codeInline: 'bg-white/10 text-blue-50',
    codeBlockPre: 'bg-[#0d1117]',
    codeCopyBtn: 'bg-slate-600 text-white',
  },
  dark: {
    pageBg: 'bg-[#0B0B0A]',
    panelBg: 'bg-[#111111]',
    cardBg: 'bg-[#1F1F1F]',
    border: 'border-gray-800',
    text: 'text-gray-100',
    mutedText: 'text-gray-400',
    inputBg: 'bg-[#1F1F1F]',
    inputGradient: 'from-[#0B0B0A] via-[#0B0B0A]',
    userBubble: 'bg-[#2A2A2A] text-gray-100',
    assistantProse: 'text-gray-200 prose-headings:text-gray-100',
    dropdownHover: 'hover:bg-white/10',
    dropdownShadow: 'shadow-xl shadow-black/50',
    accentButton: 'bg-white text-black hover:bg-gray-200',
    accentDisabled: 'bg-[#333] text-gray-500 cursor-not-allowed',
    mutedSurface: 'bg-[#333] hover:bg-[#444] text-gray-300 border border-gray-700',
    dangerSurface: 'bg-red-900/30 hover:bg-red-900/50 text-red-400',
    popupOverlay: 'bg-black/60',
    popupCard: 'bg-[#171717] border-gray-700',
    popupHeading: 'text-gray-100',
    popupText: 'text-gray-300',
    popupPrimary: 'bg-white text-black hover:opacity-90',
    editTextarea: 'bg-[#111] border-gray-700 text-white',
    editCancel: 'border-gray-700 text-gray-400 hover:bg-[#222]',
    scrollFab: 'bg-white text-black hover:bg-gray-200 shadow-lg',
    assistantMeta: 'text-gray-500',
    codeInline: 'bg-gray-700 text-gray-100',
    codeBlockPre: 'bg-[#0d1117]',
    codeCopyBtn: 'bg-slate-600 text-white',
  },
  light: {
    pageBg: 'bg-slate-50',
    panelBg: 'bg-white',
    cardBg: 'bg-white',
    border: 'border-slate-200',
    text: 'text-slate-900',
    mutedText: 'text-slate-600',
    inputBg: 'bg-white',
    inputGradient: 'from-slate-50 via-slate-50',
    userBubble: 'bg-white border border-slate-200/90 text-slate-900 shadow-sm',
    assistantProse: 'text-slate-800 prose-headings:text-slate-900 prose-p:text-slate-800 prose-strong:text-slate-900',
    dropdownHover: 'hover:bg-slate-100',
    dropdownShadow: 'shadow-lg shadow-slate-300/40',
    accentButton: 'bg-slate-900 text-white hover:bg-slate-800',
    accentDisabled: 'bg-slate-200 text-slate-400 cursor-not-allowed',
    mutedSurface: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200',
    dangerSurface: 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-100',
    popupOverlay: 'bg-slate-900/40',
    popupCard: 'bg-white border-slate-200 shadow-xl',
    popupHeading: 'text-slate-900',
    popupText: 'text-slate-600',
    popupPrimary: 'bg-slate-900 text-white hover:bg-slate-800',
    editTextarea: 'bg-white border-slate-300 text-slate-900',
    editCancel: 'border-slate-300 text-slate-600 hover:bg-slate-50',
    scrollFab: 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg',
    assistantMeta: 'text-slate-600',
    codeInline: 'bg-slate-100 text-slate-900',
    codeBlockPre: 'bg-slate-950',
    codeCopyBtn: 'bg-slate-700 text-white',
  },
};

const newClientKey = () =>
  globalThis.crypto?.randomUUID?.() ?? `k-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

const Chat = () => {
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const feedRef = useRef(null);
  const scrollRafRef = useRef(null);
  // Streaming UI: avoid updating React state on every token.
  const assistantMsgIndexRef = useRef(null);
  const assistantContentRef = useRef('');
  const assistantRafRef = useRef(null);
  const { user } = useContext(AuthContext);
  const { setSessions, activeSession, setActiveSession, startNewSession, deleteSession } =
    useContext(ChatContext) || {};
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [model, setModel] = useState('Any');
  const [availableModels, setAvailableModels] = useState([]);
  const [availableEntities, setAvailableEntities] = useState([]);
  const [selectedEntityId, setSelectedEntityId] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const isStreamingRef = useRef(false);
  const [popupError, setPopupError] = useState('');
  const [chatTheme, setChatTheme] = useState(localStorage.getItem(CHAT_THEME_KEY) || 'midnight');
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const activeRequestRef = useRef(null);
  const theme = CHAT_THEMES[chatTheme] || CHAT_THEMES.midnight;

  const modelOptions = useMemo(
    () => [{ value: 'Any', label: 'Auto' }, ...availableModels.map((m) => ({ value: m, label: m }))],
    [availableModels]
  );
  const entityOptions = useMemo(
    () => [
      { value: '', label: 'Default Chat' },
      ...availableEntities.map((ent) => ({ value: ent.id, label: ent.name })),
    ],
    [availableEntities]
  );

  // Keep the app-level `dark` class in sync with the chat theme.
  // Sidebar + Layout use `dark:*` utilities, so without this the sidebar stays dark.
  useEffect(() => {
    const isDarkMode = chatTheme !== 'light';
    document.documentElement.classList.toggle('dark', isDarkMode);
    // Some setups/styles key off `body.dark` instead of `html.dark`.
    document.body?.classList.toggle('dark', isDarkMode);
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');

    // Inform components (like Sidebar) that don't depend on Tailwind's `dark:` variant.
    window.dispatchEvent(
      new CustomEvent('chatThemeChanged', { detail: { chatTheme } })
    );
  }, [chatTheme]);

  useEffect(() => {
    API.get('/api/nodes/available')
      .then((res) => {
        const models = Array.isArray(res.data) ? res.data : [];
        setAvailableModels(models);
      })
      .catch(console.error);

    API.get('/api/entities')
      .then((res) => {
        const ents = Array.isArray(res.data) ? res.data : [];
        setAvailableEntities(ents);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (model !== 'Any' && !availableModels.includes(model)) {
      setModel('Any');
    }
  }, [availableModels, model]);

  useEffect(() => {
    localStorage.setItem(CHAT_THEME_KEY, chatTheme);
  }, [chatTheme]);
  // Scroll to bottom when messages change, but not while the assistant is streaming —
  // inference updates should not yank the viewport; scroll stays user-controlled until stream ends.
  useLayoutEffect(() => {
    if (isStreaming) return;
    const el = feedRef.current;
    if (!el) return;
    if (scrollRafRef.current != null) cancelAnimationFrame(scrollRafRef.current);
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      el.scrollTop = el.scrollHeight;
    });
    return () => {
      if (scrollRafRef.current != null) cancelAnimationFrame(scrollRafRef.current);
    };
  }, [messages, isStreaming]);
  // Load messages only when the selected session *id* changes — not when activeSession
  // is replaced with a new object (e.g. title update or stream metadata). Otherwise a
  // refetch mid-stream overwrites optimistic messages and the stream updates the wrong row.
  useEffect(() => {
    isStreamingRef.current = isStreaming;
  }, [isStreaming]);

  useEffect(() => {
    const sessionId = activeSession?.id;
    if (!sessionId) {
      setMessages([]);
      return;
    }
    API.get(`/api/chat-messages/${sessionId}`)
      .then((res) =>
        setMessages((prev) => {
          // First-turn race guard:
          // When a draft chat receives a new server session id, this fetch can return []
          // before the stream completes and messages are persisted in DB.
          // Keep optimistic in-memory messages so the user doesn't see them disappear.
          if (isStreamingRef.current && Array.isArray(res.data) && res.data.length === 0 && prev.length > 0) {
            return prev;
          }
          return res.data;
        })
      )
      .catch(console.error);
  }, [activeSession?.id]);

  const handleEditClick = (msg) => {
    setEditingId(msg.id);
    setEditContent(msg.content);
  };

  const submitEdit = async (msgId, idx) => {
    try {
      await API.put(`/api/chat-messages/${msgId}`, { content: editContent });
      setMessages(prev => {
        const arr = [...prev];
        arr[idx].content = editContent;
        return arr;
      });
      setEditingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const deleteMessage = async (msgId, idx) => {
    if (!msgId) return;
    try {
      await API.delete(`/api/chat-messages/${msgId}`);
      setMessages(prev => prev.filter((_, i) => i !== idx));
    } catch (e) {
      console.error(e);
    }
  };
  const scrollToBottom = () => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  const exportChatAsJson = () => {
    const transcript = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map(({ role, content }) => ({ role, content }));
    if (transcript.length === 0) return;
    const safeTitle = (activeSession?.title || 'chat')
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'chat';
    const blob = new Blob([JSON.stringify(transcript, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeTitle}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteChat = async () => {
    if (!activeSession || isStreaming) return;
    if (!activeSession.id) {
      if (messages.length === 0) return;
      if (!window.confirm('Clear this conversation?')) return;
      setMessages([]);
      return;
    }
    if (!window.confirm('Delete this chat permanently? This cannot be undone.')) return;
    try {
      await deleteSession(activeSession.id);
    } catch (e) {
      console.error(e);
    }
  };

  const canExport =
    messages.some((m) => m.role === 'user' || m.role === 'assistant') && !isStreaming;
  const canDelete =
    activeSession &&
    !isStreaming &&
    (activeSession.id ? true : messages.length > 0);

  const sendMessage = async () => {
    if (!input.trim() || !activeSession) return;

    const payload = {
      sessionId: activeSession?.id || undefined,
      modelName: model === 'Any' ? undefined : model,
      message: input,
      context_entity_id: selectedEntityId || undefined
    };

    const userMsg = { role: 'user', content: input, _clientKey: newClientKey() };
    const assistantPlaceholder = { role: 'assistant', content: '', _clientKey: newClientKey() };
    setInput('');
    assistantContentRef.current = '';
    assistantMsgIndexRef.current = null;
    if (assistantRafRef.current != null) cancelAnimationFrame(assistantRafRef.current);
    assistantRafRef.current = null;
    setMessages((prev) => {
      // Keep a direct reference to the placeholder index so stream updates never touch
      // the wrong message (even if the message list changes order/length).
      assistantMsgIndexRef.current = prev.length + 1;
      return [...prev, userMsg, assistantPlaceholder];
    });

    setIsStreaming(true);
    // One scroll after submit so the user's new message is in view; further token updates won't auto-scroll.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = feedRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      });
    });
    activeRequestRef.current = new AbortController();

    try {
      const streamUrl = getApiUrl('/api/chat/stream');
      if (import.meta.env.DEV) {
        console.log('[Chat] POST stream:', streamUrl, 'origin:', window.location.origin);
      }
      const response = await fetch(streamUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
        signal: activeRequestRef.current.signal
      });

      if (!response.ok) {
        let backendError = 'Failed to stream';
        try {
          const errJson = await response.json();
          backendError = errJson?.error || backendError;
        } catch (_) {
          // Ignore non-JSON error bodies.
        }

        if (response.status === 503 || /offline|no online model|no active nodes/i.test(backendError)) {
          setPopupError(backendError);
        }

        throw new Error(backendError);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let assistantContent = '';
      let hasReceivedAssistantChunk = false;
      let pendingEvent = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            pendingEvent = line.replace('event: ', '').trim();
            continue;
          }

          if (line.startsWith('data: ')) {
            const dataStr = line.replace('data: ', '').trim();
            if (dataStr && dataStr !== '{}') {
              const parsed = JSON.parse(dataStr);

              // Persisted DB ids — enable Edit/Delete immediately without refresh
              if (pendingEvent === 'done') {
                const userMsgId = parsed.userMessageId;
                const assistantMsgId = parsed.messageId;
                const idx = assistantMsgIndexRef.current;
                setMessages((prev) => {
                  const next = [...prev];
                  if (idx != null && idx >= 1 && idx < next.length) {
                    if (userMsgId != null && next[idx - 1]?.role === 'user') {
                      next[idx - 1] = { ...next[idx - 1], id: userMsgId };
                    }
                    if (assistantMsgId != null && next[idx]?.role === 'assistant') {
                      next[idx] = { ...next[idx], id: assistantMsgId };
                    }
                  }
                  return next;
                });
                pendingEvent = '';
                continue;
              }

              if (pendingEvent === 'session' && parsed.sessionId) {
                const sessionFromServer = { id: parsed.sessionId, title: parsed.title || 'New Chat' };
                setActiveSession(sessionFromServer);
                setSessions(prev => {
                  const exists = prev.some(s => s.id === parsed.sessionId);
                  if (exists) {
                    return prev.map(s => (s.id === parsed.sessionId ? { ...s, ...sessionFromServer } : s));
                  }
                  return [...prev, sessionFromServer];
                });
                pendingEvent = '';
                continue;
              }

              if (pendingEvent === 'sessionTitle' && parsed.title) {
                console.log('[Chat] Received sessionTitle event:', parsed.title);
                setActiveSession(prev => (prev ? { ...prev, title: parsed.title } : prev));
                setSessions(prev => prev.map(s => (s.id === parsed.sessionId ? { ...s, title: parsed.title } : s)));
                pendingEvent = '';
                continue;
              }

              if (pendingEvent === 'error' && parsed.error) {
                console.log('[Chat] Received stream error event:', parsed.error);
                if (/offline|no online model|no active nodes/i.test(parsed.error)) {
                  setPopupError(parsed.error);
                }
                pendingEvent = '';
                continue;
              }

              if (parsed.content) {
                hasReceivedAssistantChunk = true;
                assistantContent += parsed.content;
                assistantContentRef.current = assistantContent;

                // Throttle UI updates to once per animation frame.
                if (assistantRafRef.current == null) {
                  assistantRafRef.current = requestAnimationFrame(() => {
                    assistantRafRef.current = null;
                    const renderContent = assistantContentRef.current;
                    const idx = assistantMsgIndexRef.current;

                    setMessages((prev) => {
                      const newMessages = [...prev];
                      if (idx != null && idx >= 0 && idx < newMessages.length) {
                        if (newMessages[idx]?.role === 'assistant') {
                          newMessages[idx] = { ...newMessages[idx], content: renderContent };
                          return newMessages;
                        }
                      }

                      // Fallback: update last assistant message in case index was not set.
                      const lastIdx = newMessages.length - 1;
                      if (newMessages[lastIdx]?.role === 'assistant') {
                        newMessages[lastIdx] = { ...newMessages[lastIdx], content: renderContent };
                      }
                      return newMessages;
                    });
                  });
                }
              }
            }

            pendingEvent = '';
          }
        }
      }

      // Ensure the final assistantContent is rendered even if the stream ends
      // before the last rAF tick.
      if (assistantRafRef.current != null) {
        cancelAnimationFrame(assistantRafRef.current);
        assistantRafRef.current = null;
        const renderContent = assistantContentRef.current;
        const idx = assistantMsgIndexRef.current;
        setMessages((prev) => {
          const newMessages = [...prev];
          if (idx != null && idx >= 0 && idx < newMessages.length) {
            if (newMessages[idx]?.role === 'assistant') {
              newMessages[idx] = { ...newMessages[idx], content: renderContent };
              return newMessages;
            }
          }
          const lastIdx = newMessages.length - 1;
          if (newMessages[lastIdx]?.role === 'assistant') {
            newMessages[lastIdx] = { ...newMessages[lastIdx], content: renderContent };
          }
          return newMessages;
        });
      }

      // If stream connected but produced no assistant chunks, treat as offline/unavailable.
      if (!hasReceivedAssistantChunk) {
        const emptyStreamError = 'Model is offline or unavailable right now.';
        console.log('[Chat] Stream ended without assistant chunks. Showing offline popup.');
        setPopupError(emptyStreamError);
        throw new Error(emptyStreamError);
      }

    } catch (err) {
      if (err.name === 'AbortError') console.log('[Chat] stream aborted');
      else {
        console.error('[Chat] sendMessage failed:', err.message, err);
      }
    } finally {
      setIsStreaming(false);
      activeRequestRef.current = null;
    }
  };

  const stopStreaming = () => {
    if (activeRequestRef.current) {
      activeRequestRef.current.abort();
      setIsStreaming(false);
    }
  };

  const inputGradient = theme.inputGradient || 'from-[#0B1730] via-[#0B1730]';

  return (
    <div className={`flex w-full min-h-0 h-full ${theme.pageBg} ${theme.text}`}>
      {popupError && (
        <div className={`fixed inset-0 z-[70] flex items-center justify-center px-4 ${theme.popupOverlay}`}>
          <div className={`w-full max-w-md rounded-2xl border p-5 ${theme.popupCard}`}>
            <h3 className={`text-lg font-semibold ${theme.popupHeading}`}>Model Offline</h3>
            <p className={`mt-2 text-sm ${theme.popupText}`}>{popupError}</p>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setPopupError('')}
                className={`px-4 py-2 rounded-lg ${theme.popupPrimary}`}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Main Chat Canvas */}
      <section className="flex-1 flex flex-col items-center relative h-full min-h-0 w-full">
        {/* Top bar: model + theme — single horizontal row, compact on mobile */}
        {activeSession && (
          <div className="w-full shrink-0 flex justify-center px-2 sm:px-4 py-2 overflow-visible">
            <div
              className={`inline-flex flex-row flex-nowrap items-center gap-2 sm:gap-2.5 w-fit max-w-full min-h-[40px] sm:min-h-[40px] rounded-xl border px-2 sm:px-3 py-1.5 overflow-x-auto overflow-y-visible [scrollbar-width:thin] ${theme.border} ${theme.panelBg || theme.inputBg}`}
            >
              <label className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0 w-fit">
                <FaMicrochip className={`text-xs sm:text-sm flex-shrink-0 opacity-70 ${theme.mutedText}`} aria-hidden />
                <span className={`hidden sm:inline text-[10px] sm:text-xs font-medium uppercase tracking-wide flex-shrink-0 ${theme.mutedText}`}>Model</span>
                <ToolbarPortalSelect
                  ariaLabel="Model"
                  theme={theme}
                  value={model}
                  onChange={setModel}
                  options={modelOptions}
                />
              </label>

              <label className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0 w-fit">
                <span className={`text-[10px] sm:text-xs font-medium uppercase tracking-wide flex-shrink-0 ${theme.mutedText}`}>Agent Selection Interface</span>
                <ToolbarPortalSelect
                  ariaLabel="Knowledge Entity Scope"
                  theme={theme}
                  value={selectedEntityId}
                  onChange={(v) => setSelectedEntityId(v === '' || v == null ? '' : String(v))}
                  options={entityOptions}
                />
              </label>

              <div className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0 w-fit overflow-visible relative z-[55]">
                <div className="sm:hidden">
                  <ChatMobileToolbarMenu
                    theme={theme}
                    chatTheme={chatTheme}
                    onChatThemeChange={setChatTheme}
                    onExport={exportChatAsJson}
                    canExport={canExport}
                    onDelete={handleDeleteChat}
                    canDelete={canDelete}
                    deleteLabel={activeSession?.id ? 'Delete this chat' : 'Clear conversation'}
                  />
                </div>
                <div className="hidden sm:inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={exportChatAsJson}
                    disabled={!canExport}
                    title="Export conversation as JSON"
                    aria-label="Export conversation as JSON"
                    className={`flex items-center justify-center min-w-[36px] min-h-[36px] rounded-lg border text-sm transition-opacity ${theme.border} ${theme.inputBg} ${theme.text} ${canExport ? 'hover:opacity-90' : 'opacity-40 cursor-not-allowed'
                      }`}
                  >
                    <FaDownload className="text-sm" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteChat}
                    disabled={!canDelete}
                    title={activeSession?.id ? 'Delete this chat' : 'Clear conversation'}
                    aria-label={activeSession?.id ? 'Delete this chat' : 'Clear conversation'}
                    className={`flex items-center justify-center min-w-[36px] min-h-[36px] rounded-lg border text-sm transition-opacity ${theme.border} ${theme.inputBg} ${canDelete ? 'text-red-500 hover:opacity-90' : `${theme.text} opacity-40 cursor-not-allowed`
                      }`}
                  >
                    <FaTrash className="text-sm" aria-hidden />
                  </button>
                  <div className="w-fit">
                    <ChatThemePicker value={chatTheme} onChange={setChatTheme} theme={theme} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Message Feed */}
        {/* <div className="flex-1 w-full max-w-3xl overflow-y-auto px-4 py-8 space-y-6 pb-40"> */}
        <div
          ref={feedRef}
          className="flex-1 w-full max-w-3xl overflow-y-auto overflow-x-hidden px-3 sm:px-4 py-6 sm:py-8 space-y-4 sm:space-y-6 pb-36 sm:pb-40 min-h-0"
          onScroll={(e) => {
            const el = e.currentTarget;
            const isNearBottom =
              el.scrollHeight - el.scrollTop - el.clientHeight < 100;

            setShowScrollBtn(!isNearBottom);
          }}
        >
          {messages.length === 0 && activeSession && (
            <div className={`h-full flex items-center justify-center ${theme.mutedText}`}>
              <p>Type a message to begin...</p>
            </div>
          )}
          {!activeSession && (
            <div className={`h-full flex flex-col items-center justify-center ${theme.mutedText}`}>
              <h2 className={`text-2xl font-bold mb-2 ${theme.text}`}>How can I help you today?</h2>
              <p className="text-sm">Select or start a new chat session from the sidebar.</p>
            </div>
          )}

          {messages.map((msg, idx) => {
            const msgKey = msg.id ?? msg._clientKey ?? `fallback-${idx}`;
            const isAssistantStreaming =
              msg.role === 'assistant' && isStreaming && idx === messages.length - 1;
            return (
              <motion.div
                key={msgKey}
                initial={isAssistantStreaming ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex w-full group ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`relative max-w-[min(92vw,42rem)] sm:max-w-[85%] rounded-2xl px-4 sm:px-5 py-3 min-h-[24px] ${msg.role === 'user'
                    ? theme.userBubble
                    : 'bg-transparent'
                    }`}
                >

                  {msg.role === 'user' && !isStreaming && msg.id && (
                    <div className="hidden md:flex absolute top-2 -left-[4.5rem] opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                      <button type="button" onClick={() => handleEditClick(msg)} className={`p-1.5 text-xs rounded ${theme.mutedSurface}`}>Edit</button>
                      <button type="button" onClick={() => deleteMessage(msg.id, idx)} className={`p-1.5 text-xs rounded ${theme.dangerSurface}`}>Del</button>
                    </div>
                  )}

                  {msg.role === 'assistant' && !isStreaming && msg.id && (
                    <div className="hidden md:flex absolute top-2 -right-[6rem] opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(msg.content)}
                        className={`p-1.5 text-xs rounded ${theme.mutedSurface}`}
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditClick(msg)}
                        className={`p-1.5 text-xs rounded ${theme.mutedSurface}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMessage(msg.id, idx)}
                        className={`p-1.5 pr-4 text-xs rounded ${theme.dangerSurface}`}
                      >
                        Del
                      </button>
                    </div>
                  )}

                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-[10px] text-gray-900 dark:text-white font-bold">AI</div>
                      <span className={`text-xs font-semibold ${theme.assistantMeta}`}>Assistant</span>
                    </div>
                  )}

                  {editingId === msg.id ? (
                    <div className="flex flex-col gap-2 mt-2 min-w-[200px]">
                      <textarea
                        className={`w-full text-sm p-2 rounded border focus:ring-1 focus:ring-blue-500/40 outline-none resize-y min-h-[80px] ${theme.editTextarea}`}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setEditingId(null)} className={`px-3 py-1 text-xs rounded border ${theme.editCancel}`}>Cancel</button>
                        <button onClick={() => submitEdit(msg.id, idx)} className={`px-3 py-1 text-xs rounded ${theme.accentButton}`}>Save</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        className={
                          msg.role === 'assistant'
                            ? `prose prose-sm sm:prose-base prose-p:leading-relaxed prose-pre:max-w-full max-w-none ${theme.assistantProse}`
                            : undefined
                        }
                      >
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          // Live parsing while streaming; disable syntax highlighting while streaming
                          // to reduce reflow/jitter.
                          rehypePlugins={isAssistantStreaming ? [] : [rehypeHighlight]}
                          components={{
                            pre({ children }) {
                              return (
                                <div className="relative group my-1">
                                  <pre
                                    className={`rounded-lg p-3 overflow-x-auto text-sm ${theme.codeBlockPre}`}
                                  >
                                    {children}
                                  </pre>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      const pre = e.currentTarget.parentElement?.querySelector('pre');
                                      navigator.clipboard.writeText(pre?.innerText ?? '');
                                    }}
                                    className={`absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-xs px-2 py-1 rounded ${theme.codeCopyBtn}`}
                                  >
                                    Copy
                                  </button>
                                </div>
                              );
                            },
                            code({ inline, className, children, ...props }) {
                              return inline ? (
                                <code className={`px-1 py-0.5 rounded text-sm ${theme.codeInline}`}>
                                  {children}
                                </code>
                              ) : (
                                <code className={className} {...props}>
                                  {children}
                                </code>
                              );
                            },
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                        {isAssistantStreaming && (
                          <span className="animate-pulse ml-0.5 inline-block align-text-bottom">▍</span>
                        )}
                      </div>

                      {msg.id && !isStreaming && (
                        <div className="md:hidden flex flex-row flex-wrap gap-2 mt-3 justify-end">
                          {msg.role === 'assistant' && (
                            <>
                              <button type="button" onClick={() => navigator.clipboard.writeText(msg.content)} className={`px-3 py-2 text-xs rounded-lg min-h-[44px] ${theme.mutedSurface}`}>Copy</button>
                              <button type="button" onClick={() => handleEditClick(msg)} className={`px-3 py-2 text-xs rounded-lg min-h-[44px] ${theme.mutedSurface}`}>Edit</button>
                              <button type="button" onClick={() => deleteMessage(msg.id, idx)} className={`px-3 py-2 text-xs rounded-lg min-h-[44px] ${theme.dangerSurface}`}>Del</button>
                            </>
                          )}
                          {msg.role === 'user' && (
                            <>
                              <button type="button" onClick={() => handleEditClick(msg)} className={`px-3 py-2 text-xs rounded-lg min-h-[44px] ${theme.mutedSurface}`}>Edit</button>
                              <button type="button" onClick={() => deleteMessage(msg.id, idx)} className={`px-3 py-2 text-xs rounded-lg min-h-[44px] ${theme.dangerSurface}`}>Del</button>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {showScrollBtn && (
          <button
            onClick={scrollToBottom}
            className={`absolute bottom-24 sm:bottom-28 right-4 sm:right-6 z-50 p-3 min-w-[44px] min-h-[44px] rounded-full shadow-lg hover:scale-105 transition-all ${theme.scrollFab}`}
            aria-label="Scroll to bottom"
          >
            ↓
          </button>
        )}
        {/* Floating Input Area */}
        {activeSession && (
          <div className={`absolute bottom-0 w-full bg-gradient-to-t to-transparent pt-8 sm:pt-10 pb-[max(1rem,env(safe-area-inset-bottom))] px-3 sm:px-4 flex justify-center ${inputGradient}`}>
            <div className={`w-full max-w-3xl relative flex items-end border rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.2)] pl-3 sm:pl-4 pr-2 py-2 gap-1 ${theme.inputBg} ${theme.border}`}>
              <textarea
                rows="1"
                placeholder="Message AI..."
                className={`flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-32 min-h-[44px] py-3 overflow-y-auto outline-none text-base sm:text-sm ${theme.text}`}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !isStreaming) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />

              {isStreaming ? (
                <button
                  className="shrink-0 p-3 sm:p-2 rounded-xl transition-colors bg-red-500 text-white hover:bg-red-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
                  onClick={stopStreaming}
                  title="Stop Generating"
                  type="button"
                >
                  {/* Stop Icon */}
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
                  </svg>
                </button>
              ) : (
                <button
                  type="button"
                  className={`shrink-0 p-3 sm:p-2 rounded-xl transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center ${input.trim() ? theme.accentButton : theme.accentDisabled}`}
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  aria-label="Send message"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default Chat;
