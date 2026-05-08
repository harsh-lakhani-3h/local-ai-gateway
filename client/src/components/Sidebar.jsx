import React, { useContext, useEffect, useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from './AuthProvider';
import { ChatContext } from './ChatProvider';
import { FaPlus, FaServer, FaCode, FaProjectDiagram, FaTasks, FaSignOutAlt, FaCommentAlt } from 'react-icons/fa';

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);
  const { sessions, activeSession, setActiveSession, startNewSession } = useContext(ChatContext) || { sessions: [] };
  const navigate = useNavigate();

  const CHAT_THEME_KEY = 'chatTheme';
  const [chatTheme, setChatTheme] = useState(
    localStorage.getItem(CHAT_THEME_KEY) || 'midnight'
  );

  useEffect(() => {
    const onThemeChanged = (e) => {
      const next = e?.detail?.chatTheme;
      if (next) setChatTheme(next);
    };
    window.addEventListener('chatThemeChanged', onThemeChanged);
    return () => window.removeEventListener('chatThemeChanged', onThemeChanged);
  }, []);

  const isLight = chatTheme === 'light';
  const isMidnight = chatTheme === 'midnight';

  const asideClass = useMemo(
    () =>
      `w-[min(100vw,18rem)] sm:w-64 ${
        isLight
          ? 'bg-gray-50 border-gray-200'
          : isMidnight
            ? 'bg-[#0B1730] border-blue-800/40'
            : 'bg-[#111111] border-gray-800'
      } border-r h-[100dvh] max-h-[100dvh] flex flex-col transition-colors duration-200 sticky top-0 pb-[env(safe-area-inset-bottom)]`,
    [isLight, isMidnight]
  );

  const brandText = isLight ? 'text-gray-800' : isMidnight ? 'text-blue-50' : 'text-gray-200';
  const newChatBtnClass = isLight
    ? 'text-white bg-black border-black hover:bg-gray-900'
    : isMidnight
      ? 'bg-sky-400 text-[#0B1730] border-sky-400 hover:bg-sky-300'
      : 'text-black bg-white border-white hover:bg-gray-200';

  const labelText = isLight
    ? 'text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1'
    : isMidnight
      ? 'text-xs font-semibold text-blue-200/70 uppercase tracking-wider block mb-1'
      : 'text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1';

  const itemBtnActiveClass = isLight
    ? 'bg-gray-200 text-gray-900'
    : isMidnight
      ? 'bg-[#122145] text-blue-50'
      : 'bg-[#2A2A2A] text-white';

  const itemBtnClass = isLight
    ? 'text-gray-600 hover:bg-gray-100'
    : isMidnight
      ? 'text-blue-200/70 hover:bg-[#122145] hover:text-blue-50'
      : 'text-gray-400 hover:bg-[#222222] hover:text-gray-300';

  const itemIconClass = isLight ? 'text-gray-400' : isMidnight ? 'text-blue-200/70' : 'text-gray-500';
  const emptyTextClass = isLight ? 'text-gray-400' : isMidnight ? 'text-blue-200/70' : 'text-gray-500';

  const navItemClass = (isActive) =>
    `flex items-center gap-2 px-3 py-3 sm:py-2 min-h-[44px] text-sm font-medium rounded-md transition-colors ${
      isActive ? itemBtnActiveClass : itemBtnClass
    }`;

  const adminIconClass = itemIconClass;

  const footerBorderClass = isLight ? 'border-gray-200' : isMidnight ? 'border-blue-800/40' : 'border-gray-800';
  const footerHoverClass = isLight ? 'hover:bg-gray-100' : isMidnight ? 'hover:bg-[#122145]' : 'hover:bg-[#222222]';
  const userEmailClass = isLight ? 'text-gray-700' : isMidnight ? 'text-blue-50' : 'text-gray-200';
  const logoutClass = isLight
    ? 'text-gray-400 hover:text-red-500 hover:bg-red-50'
    : isMidnight
      ? 'text-blue-200/70 hover:text-red-400 hover:bg-red-900/20'
      : 'text-gray-400 hover:text-red-400 hover:bg-red-900/20';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null; // Only show for logged in users

  const isAdmin = user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');

  return (
    <aside className={asideClass}>
      
      {/* Brand / Logo Area */}
      <div className="p-4 flex items-center justify-between">
        <span className={`font-semibold ${brandText}`}>
          Private Assistant
        </span>
      </div>

      <div className="px-3 pb-3">
        <button 
          type="button"
          onClick={() => {
            if (startNewSession) startNewSession();
            navigate('/chat');
          }}
          className={`w-full flex items-center justify-center gap-2 px-3 py-3 sm:py-2.5 min-h-[48px] text-sm font-semibold ${newChatBtnClass} border rounded-md transition-colors shadow-sm`}
        >
          <FaPlus className="text-xs" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        <div className="pt-3 pb-2">
          <span className={`px-3 ${labelText}`}>
            Chat History
          </span>
          {sessions && sessions.length > 0 ? (
            sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  if (setActiveSession) setActiveSession(s);
                  navigate('/chat');
                }}
                className={`w-full flex items-center gap-2 px-3 py-3 sm:py-2 min-h-[44px] text-left text-sm font-medium rounded-md transition-colors ${
                  activeSession?.id === s.id ? itemBtnActiveClass : itemBtnClass
                }`}
              >
                <FaCommentAlt className={`${itemIconClass} flex-shrink-0 text-xs`} />
                <span className="truncate">{s.title || `Session ${s.id}`}</span>
              </button>
            ))
          ) : (
            <p className={`px-3 py-2 text-xs ${emptyTextClass}`}>No chats yet.</p>
          )}
        </div>

        {isAdmin && (
          <>
            <div className="pt-4 pb-2">
              <span className={`px-3 ${labelText}`}>
                Admin
              </span>
            </div>
            <NavLink to="/admin/users" className={({ isActive }) => navItemClass(isActive)}>
              <FaTasks className={`${adminIconClass}`} />
              Users
            </NavLink>
            <NavLink to="/admin/knowledge" className={({ isActive }) => navItemClass(isActive)}>
              <FaProjectDiagram className={`${adminIconClass}`} />
              Knowledge Base
            </NavLink>
            <NavLink to="/admin/templates" className={({ isActive }) => navItemClass(isActive)}>
              <FaCode className={`${adminIconClass}`} />
              Templates
            </NavLink>
            <NavLink to="/admin/nodes" className={({ isActive }) => navItemClass(isActive)}>
              <FaServer className={`${adminIconClass}`} />
              Nodes
            </NavLink>
          </>
        )}
      </div>

      {/* User Area Footer */}
      <div className={`p-3 border-t ${footerBorderClass} flex items-center justify-between`}>
        <div
          className={`flex items-center gap-3 px-3 py-2 flex-1 rounded-md ${footerHoverClass} transition-colors cursor-pointer`}
          onClick={() => navigate('/settings')}
        >
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white flex-shrink-0 font-medium shadow-sm">
            {user.email.charAt(0).toUpperCase()}
          </div>
          <div className="overflow-hidden flex-1">
            <p className={`text-sm font-medium ${userEmailClass} truncate`}>{user.email}</p>
            <p className="text-xs text-gray-500 truncate">{user.role}</p>
          </div>
        </div>
        
        <button 
          onClick={handleLogout}
          title="Sign Out"
          className={`p-2 ml-1 ${logoutClass} rounded-md transition-colors flex-shrink-0`}
        >
          <FaSignOutAlt className="text-sm" />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
