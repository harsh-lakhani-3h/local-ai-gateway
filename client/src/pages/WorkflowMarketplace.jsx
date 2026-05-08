import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';

const WorkflowMarketplace = () => {
  const [workflows, setWorkflows] = useState([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await API.get('/api/workflows');
        setWorkflows(data);
      } catch (e) {
        console.error(e);
      }
    };
    fetch();
  }, []);

  return (
    <div className="max-w-4xl mx-auto w-full">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Data Processing Workflows</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Select an automated NLP pipeline designed by administrators to process your data.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workflows.length === 0 ? (
          <div className="col-span-2 bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-gray-800 rounded-lg p-8 flex flex-col items-center justify-center text-center">
            <svg className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">No Workflows Available</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Admins need to design and publish processing pipelines.</p>
          </div>
        ) : workflows.map((wf) => (
          <div key={wf.id} className="bg-white dark:bg-[#111111] p-5 rounded-lg border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md dark:hover:bg-[#161616] transition-all flex flex-col">
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">{wf.name}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 line-clamp-3 leading-relaxed">{wf.description}</p>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Ready for Batch Tasks</span>
              <Link 
                to={`/admin/workflows/${wf.id}/run`} 
                className="px-4 py-1.5 text-xs bg-black text-white dark:bg-white dark:text-black rounded-md font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
              >
                Launch Pipeline
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkflowMarketplace;
