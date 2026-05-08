import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => (
  <div className="min-h-screen bg-gray-50 dark:bg-[#0B0B0A] flex flex-col items-center justify-center p-6 text-gray-900 dark:text-gray-100 font-sans">
    <div className="max-w-xl w-full text-center space-y-8">
      <div className="space-y-4">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
          <span className="text-black dark:text-gray-900 dark:text-white">Private Assistant</span>
        </h1>
        <p className="text-lg text-gray-500 dark:text-gray-400 max-w-lg mx-auto leading-relaxed">
          A minimal, private space to work with AI—chat, manage models, and keep your workflow in one calm place.
        </p>
      </div>
      
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <Link 
          to="/login" 
          className="w-full sm:w-auto px-8 py-3 rounded-md bg-black text-white dark:bg-white dark:text-black font-medium hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors shadow-sm"
        >
          Login
        </Link>
        <Link 
          to="/register" 
          className="w-full sm:w-auto px-8 py-3 rounded-md bg-white text-gray-900 border border-gray-200 dark:bg-[#111111] dark:text-gray-100 dark:border-gray-800 font-medium hover:bg-gray-50 dark:hover:bg-[#1A1A1A] transition-colors shadow-sm"
        >
          Register
        </Link>
      </div>
    </div>
  </div>
);

export default Home;
