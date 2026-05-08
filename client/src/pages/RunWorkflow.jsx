import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api";

const RunWorkflow = () => {
  const { id } = useParams();               // workflow id from URL
  const navigate = useNavigate();
  const [workflow, setWorkflow] = useState(null);
  const [inputData, setInputData] = useState("");
  const [status, setStatus] = useState("idle"); // idle | running | done | error
  const [error, setError] = useState(null);

  // Load workflow details once
  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await API.get(`/api/workflows/${id}`);
        setWorkflow(data);
      } catch (e) {
        setError("Unable to load workflow");
      }
    };
    fetch();
  }, [id]);

  const run = async () => {
    if (!inputData.trim()) return;
    setStatus("running");
    setError(null);
    try {
      await API.post(`/api/workflows/${id}/run`, { input_data: inputData });
      setStatus("done");
      // after a short delay, go back to marketplace
      setTimeout(() => navigate("/admin/workflows"), 1500);
    } catch (e) {
      setError(e.response?.data?.error || "Run failed");
      setStatus("error");
    }
  };

  if (error && !workflow) {
    return (
      <div className="max-w-4xl mx-auto w-full p-8 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400">
        {error}
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="max-w-4xl mx-auto w-full">
        <div className="animate-pulse bg-gray-100 dark:bg-[#111111] h-64 rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto w-full">
      <button 
        onClick={() => navigate('/admin/workflows')}
        className="mb-6 flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors group"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to Marketplace
      </button>

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{workflow.name}</h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm max-w-2xl leading-relaxed">{workflow.description}</p>
      </div>

      <div className="bg-white dark:bg-[#111111] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden mb-8">
        <div className="p-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Input Content Data
          </label>
          <textarea
            rows={8}
            placeholder="Paste source text here (e.g. resume, transcript, raw data) for the Private Assistant workflow..."
            className="w-full p-4 rounded-md bg-gray-50 dark:bg-[#1A1A1A] border-gray-300 dark:border-gray-700 border text-gray-900 dark:text-white focus:ring-2 focus:ring-black dark:focus:ring-white outline-none font-mono text-sm resize-y"
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
          />
        </div>
        
        <div className="p-6 bg-gray-50 dark:bg-[#0B0B0A] border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div className="text-sm font-medium">
            {status === "error" && <span className="text-red-500">❌ {error}</span>}
            {status === "done" && <span className="text-green-500">✅ Job queued and processing...</span>}
            {status === "idle" && <span className="text-gray-500">Ready</span>}
            {status === "running" && <span className="text-blue-500 flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Deploying Pipeline...
            </span>}
          </div>
          <button
            className={`px-6 py-2.5 rounded-md font-semibold text-sm transition-all shadow-sm
              ${status === "running" 
                ? 'bg-gray-300 text-gray-500 dark:bg-gray-800 dark:text-gray-600 cursor-not-allowed' 
                : 'bg-black text-white dark:bg-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200'}`}
            disabled={status === "running"}
            onClick={run}
          >
            {status === "running" ? "Processing..." : "Execute Workflow"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RunWorkflow;
