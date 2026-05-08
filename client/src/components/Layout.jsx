// src/components/Layout.jsx
import React, { useContext, useEffect } from 'react';
import { AuthContext } from './AuthProvider';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import { FaBars } from 'react-icons/fa';

const Layout = () => {
  const { user } = useContext(AuthContext);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const location = useLocation();

  // Apply persisted theme on mount
  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'dark';
    document.documentElement.classList.toggle('dark', saved === 'dark');
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex h-[100dvh] min-h-0 bg-white dark:bg-[#0B0B0A] text-gray-800 dark:text-gray-200 overflow-hidden font-sans relative">
      
      {/* Mobile Header logic for small screens */}
      {user && (
        <div className="md:hidden flex items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0B0B0A] z-20 absolute top-0 w-full min-h-14">
          <span className="font-semibold text-gray-800 dark:text-gray-200 truncate pr-2">Private Assistant</span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-3 -mr-1 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
             <FaBars size={20} />
          </button>
        </div>
      )}

      {/* Sidebar Overlay and transition logic */}
      {user && (
        <>
          {/* Mobile Background Overlay */}
          {mobileMenuOpen && (
            <div 
              className="fixed inset-0 bg-black/50 z-30 md:hidden" 
              onClick={() => setMobileMenuOpen(false)}
            />
          )}
          <div className={`fixed inset-y-0 left-0 z-40 transform ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-300 ease-in-out`}>
            <Sidebar />
          </div>
        </>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 h-full pt-[calc(3.5rem+env(safe-area-inset-top))] md:pt-0">
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
