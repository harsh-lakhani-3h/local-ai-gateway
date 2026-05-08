import React, { createContext, useState, useContext, useEffect } from 'react';
import API from '../api';
import { AuthContext } from './AuthProvider';

export const ChatContext = createContext();
const getLastActiveChatKey = (userId) => `lastActiveChatId:${userId}`;
const createDraftSession = () => ({ id: null, title: 'New Chat', isDraft: true });

export const ChatProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);

  useEffect(() => {
    if (user) {
      API.get('/api/chat-sessions', { params: { userId: user.id } })
        .then((res) => {
            setSessions(res.data);

            if (res.data.length === 0) {
              setActiveSession(createDraftSession());
              return;
            }

            const savedSessionId = Number(localStorage.getItem(getLastActiveChatKey(user.id)));
            const restoredSession = res.data.find((s) => s.id === savedSessionId);

            if (restoredSession) {
              setActiveSession(restoredSession);
            } else {
              setActiveSession(res.data[res.data.length - 1]);
            }
        })
        .catch(console.error);
    } else {
        setSessions([]);
        setActiveSession(null);
    }
  }, [user]);

  useEffect(() => {
    if (user?.id && activeSession?.id) {
      localStorage.setItem(getLastActiveChatKey(user.id), String(activeSession.id));
    }
  }, [activeSession, user]);

  const startNewSession = async () => {
    // Keep draft chat if user is already on a fresh new-chat interface.
    if (activeSession && !activeSession.id) {
      return activeSession;
    }

    // Do not switch if current persisted chat has no messages.
    if (activeSession?.id) {
      try {
        const { data: existingMessages } = await API.get(`/api/chat-messages/${activeSession.id}`);
        if (!existingMessages || existingMessages.length === 0) {
          return activeSession;
        }
      } catch (error) {
        console.error('Failed to check active session messages:', error);
      }
    }

    const draftSession = createDraftSession();
    setActiveSession(draftSession);
    return draftSession;
  };

  const deleteSession = async (sessionId) => {
    await API.delete(`/api/chat-sessions/${sessionId}`);
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      setActiveSession((cur) => {
        if (cur?.id !== sessionId) return cur;
        return next.length ? next[next.length - 1] : createDraftSession();
      });
      return next;
    });
  };

  return (
    <ChatContext.Provider value={{ sessions, setSessions, activeSession, setActiveSession, startNewSession, deleteSession }}>
      {children}
    </ChatContext.Provider>
  );
};
