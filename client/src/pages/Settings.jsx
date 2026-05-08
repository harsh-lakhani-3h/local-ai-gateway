import React, { useContext } from 'react';
import { AuthContext } from '../components/AuthProvider';

const Settings = () => {
  const { user, logout } = useContext(AuthContext);

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage your account preferences and settings.</p>
      </div>
      
      <div className="bg-white dark:bg-[#111111] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profile Information</h2>
          <div className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
              <input 
                type="text" 
                placeholder="User" 
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-shadow" 
                defaultValue={user?.email?.split('@')[0] || ''}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
              <input 
                type="email" 
                placeholder="name@example.com"
                disabled
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-[#222] text-gray-500 cursor-not-allowed" 
                value={user?.email || ''}
              />
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 dark:bg-[#0B0B0A] flex justify-between">
          <button 
            onClick={logout}
            className="px-5 py-2.5 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 font-semibold rounded-md border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors shadow-sm"
          >
            Sign Out
          </button>
          
          <button className="px-5 py-2.5 bg-black text-white dark:bg-white dark:text-black font-semibold rounded-md hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors shadow-sm">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
