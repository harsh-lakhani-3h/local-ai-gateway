import React, { useEffect, useState } from 'react';
import API from '../api';

const JobViewer = () => {
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const { data } = await API.get('/api/jobs');
      setJobs(data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Job Tracker</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Monitor background processing and workflow execution tasks.</p>
        </div>
        <button 
          onClick={fetchJobs}
          className="px-3 py-1.5 text-xs font-medium rounded-md bg-gray-100 hover:bg-gray-200 text-gray-800 dark:bg-[#1A1A1A] dark:hover:bg-[#222] dark:text-gray-200 transition-colors border border-gray-200 dark:border-gray-800"
        >
          Refresh Feed
        </button>
      </div>

      <div className="bg-white dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
        <table className="w-full text-left table-auto">
          <thead className="bg-gray-50 py-2 dark:bg-[#1A1A1A] text-xs uppercase tracking-wider text-gray-500 font-semibold border-b border-gray-200 dark:border-gray-800">
            <tr>
              <th className="px-6 py-3">JobID</th>
              <th className="px-6 py-3">User Email</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 truncate">Response Sample</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {jobs.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-8 text-center text-sm text-gray-500">No batch jobs running.</td>
              </tr>
            ) : jobs.map((job) => (
              <tr key={job.id} className="hover:bg-gray-50 dark:hover:bg-[#1A1A1A] transition-colors">
                <td className="px-6 py-4 font-mono text-xs text-gray-500 dark:text-gray-400">#{job.id}</td>
                <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                  {job.User?.email || 'N/A'}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold
                    ${job.status === 'done' ? 'bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-400' : 
                      job.status === 'running' ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-400' : 
                      job.status === 'error' ? 'bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-400' : 
                      'bg-gray-100 text-gray-800 dark:bg-[#222] dark:text-gray-300'}`}
                  >
                    {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs font-mono text-gray-500 dark:text-gray-400 max-w-[200px] truncate">
                  {job.response_data ? JSON.stringify(job.response_data) : '...'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default JobViewer;
