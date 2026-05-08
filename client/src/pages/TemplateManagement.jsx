import React, { useEffect, useState } from 'react';
import API from '../api';

const TemplateManagement = () => {
  const [templates, setTemplates] = useState([]);
  const [newTemplate, setNewTemplate] = useState({ name: '', system_prompt: '' });
  const [error, setError] = useState(null);

  const [embeddingConfig, setEmbeddingConfig] = useState(null);
  const [embeddingError, setEmbeddingError] = useState(null);
  const [minConfidence, setMinConfidence] = useState(0.45);
  const [fallbackRoute, setFallbackRoute] = useState('');

  const [newRoute, setNewRoute] = useState({
    name: '',
    description: '',
    examplesText: '',
    actionType: 'prompt_injection',
    promptPosition: 'top',
    systemPrompt: '',
    toolName: '',
    endpoint: '',
    tagsText: '',
    use_rag: false,
    entity_id: ''
  });

  const [editingRouteId, setEditingRouteId] = useState(null);
  const [editingRoute, setEditingRoute] = useState({
    description: '',
    examplesText: '',
    actionType: 'prompt_injection',
    promptPosition: 'top',
    systemPrompt: '',
    toolName: '',
    endpoint: '',
    tagsText: '',
    use_rag: false,
    entity_id: ''
  });

  const [entities, setEntities] = useState([]);

  useEffect(() => {
    fetchTemplates();
    fetchEmbeddingRoutesConfig();
    API.get('/api/entities').then(res => setEntities(res.data)).catch(console.error);
  }, []);

  const fetchTemplates = async () => {
    try {
      const { data } = await API.get('/api/chat-templates');
      setTemplates(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleChange = (e) =>
    setNewTemplate({ ...newTemplate, [e.target.name]: e.target.value });

  const addTemplate = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await API.post('/api/chat-templates', newTemplate);
      setNewTemplate({ name: '', system_prompt: '' });
      fetchTemplates();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to add template');
    }
  };

  const deactivate = async (id) => {
    // Note: The original backend does not implement deactivation of templates fully, 
    // but we can provide the UI hook for it.
    try {
      await API.put(`/api/chat-templates/${id}/deactivate`);
      fetchTemplates();
    } catch (e) {
      console.error(e);
    }
  };

  const fetchEmbeddingRoutesConfig = async () => {
    setEmbeddingError(null);
    try {
      const { data } = await API.get('/api/embedding-routes');
      setEmbeddingConfig(data);
      setMinConfidence(Number(data?.min_confidence ?? 0.45));
      setFallbackRoute(data?.fallback_route || '');
    } catch (e) {
      setEmbeddingError(e.response?.data?.error || 'Failed to load embedding routes');
      console.error(e);
    }
  };

  const saveEmbeddingConfig = async (e) => {
    e.preventDefault();
    setEmbeddingError(null);
    try {
      await API.put('/api/embedding-routes/config', {
        min_confidence: Number(minConfidence),
        fallback_route: fallbackRoute,
      });
      await fetchEmbeddingRoutesConfig();
    } catch (err) {
      setEmbeddingError(err.response?.data?.error || 'Failed to update embedding config');
    }
  };

  const parseExamples = (text) =>
    String(text || '')
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);

  const parseTags = (text) =>
    String(text || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

  const buildAction = (state) => {
    if (state.actionType === 'prompt_injection') {
      return {
        type: 'prompt_injection',
        prompt_position: state.promptPosition,
        system_prompt: state.systemPrompt,
        use_rag: state.use_rag,
        entity_id: state.entity_id ? parseInt(state.entity_id) : null
      };
    }
    if (state.actionType === 'tool_call') {
      return {
        type: 'tool_call',
        tool_name: state.toolName,
        endpoint: state.endpoint,
      };
    }
    return { type: state.actionType };
  };

  const addEmbeddingRoute = async (e) => {
    e.preventDefault();
    setEmbeddingError(null);
    try {
      const body = {
        name: newRoute.name.trim(),
        description: newRoute.description.trim(),
        examples: parseExamples(newRoute.examplesText),
        action: buildAction(newRoute),
        tags: parseTags(newRoute.tagsText),
        metadata: {},
      };
      await API.post('/api/embedding-routes/routes', body);
      setNewRoute({
        name: '',
        description: '',
        examplesText: '',
        actionType: 'prompt_injection',
        promptPosition: 'top',
        systemPrompt: '',
        toolName: '',
        endpoint: '',
        tagsText: '',
        use_rag: false,
        entity_id: ''
      });
      await fetchEmbeddingRoutesConfig();
    } catch (err) {
      setEmbeddingError(err.response?.data?.error || 'Failed to add embedding route');
    }
  };

  const beginEditRoute = (route) => {
    setEditingRouteId(route.name);
    setEditingRoute({
      description: route.description || '',
      examplesText: (route.examples || []).join('\n'),
      actionType: route.action?.type || 'prompt_injection',
      promptPosition: route.action?.prompt_position || 'top',
      systemPrompt: route.action?.system_prompt || '',
      toolName: route.action?.tool_name || '',
      endpoint: route.action?.endpoint || '',
      tagsText: (route.tags || []).join(', '),
      use_rag: route.action?.use_rag || false,
      entity_id: route.action?.entity_id || ''
    });
  };

  const cancelEditRoute = () => {
    setEditingRouteId(null);
    setEditingRoute({
      description: '',
      examplesText: '',
      actionType: 'prompt_injection',
      promptPosition: 'top',
      systemPrompt: '',
      toolName: '',
      endpoint: '',
      tagsText: '',
      use_rag: false,
      entity_id: ''
    });
  };

  const saveEditedRoute = async () => {
    if (!editingRouteId) return;
    setEmbeddingError(null);
    try {
      await API.put(`/api/embedding-routes/routes/${editingRouteId}`, {
        description: editingRoute.description.trim(),
        examples: parseExamples(editingRoute.examplesText),
        action: buildAction(editingRoute),
        tags: parseTags(editingRoute.tagsText),
      });
      cancelEditRoute();
      await fetchEmbeddingRoutesConfig();
    } catch (err) {
      setEmbeddingError(err.response?.data?.error || 'Failed to update embedding route');
    }
  };

  const deleteEmbeddingRoute = async (id) => {
    if (!window.confirm(`Delete embedding route '${id}'?`)) return;
    setEmbeddingError(null);
    try {
      await API.delete(`/api/embedding-routes/routes/${id}`);
      await fetchEmbeddingRoutesConfig();
    } catch (err) {
      setEmbeddingError(err.response?.data?.error || 'Failed to delete embedding route');
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Chat Templates</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Configure system prompts and behaviors for the Assistant.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 text-sm rounded-md border border-red-200 dark:border-red-800/50">
          {error}
        </div>
      )}

      {/* Add Template Form */}
      <div className="bg-white dark:bg-[#1A1A1A] p-5 rounded-lg border border-gray-200 dark:border-gray-800 shadow-sm mb-8">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4 uppercase tracking-wider">Create New Template</h3>
        <form onSubmit={addTemplate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Template Name</label>
            <input
              name="name"
              placeholder="e.g. Code Reviewer"
              required
              className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
              value={newTemplate.name}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">System Prompt</label>
            <textarea
              name="system_prompt"
              placeholder="You are an expert software developer. Review the following code..."
              required
              rows={4}
              className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none resize-none"
              value={newTemplate.system_prompt}
              onChange={handleChange}
            />
          </div>
          <div className="flex justify-end pt-2">
            <button type="submit" className="px-5 py-2 text-sm bg-black text-white dark:bg-white dark:text-black rounded-md font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors">
              Save Template
            </button>
          </div>
        </form>
      </div>

      {/* Templates List */}
      <div className="bg-white dark:bg-[#1A1A1A] rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {templates.length === 0 ? (
            <li className="px-6 py-8 text-center text-sm text-gray-500">No chat templates created yet.</li>
          ) : templates.map((t) => (
            <li key={t.id} className="p-6 hover:bg-gray-50 dark:hover:bg-[#222] transition-colors flex flex-col sm:flex-row justify-between gap-4">
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                  {t.name}
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                    Active
                  </span>
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-mono mt-2 bg-gray-50 dark:bg-[#111] p-3 rounded border border-gray-100 dark:border-gray-800/60 line-clamp-3">
                  {t.system_prompt}
                </p>
              </div>
              <div className="flex-shrink-0 flex items-start">
                <button
                  className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-400"
                  onClick={() => deactivate(t.id)}
                >
                  Deactivate
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Embedding Route Config CRUD (routes only) */}
      <div className="mt-10">
        {embeddingError && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 text-sm rounded-md border border-red-200 dark:border-red-800/50">
            {embeddingError}
          </div>
        )}

        <div className="bg-white dark:bg-[#1A1A1A] p-5 rounded-lg border border-gray-200 dark:border-gray-800 shadow-sm mb-6">
          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4 uppercase tracking-wider">
            Routing Controls
          </h4>
          <form onSubmit={saveEmbeddingConfig} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Min Confidence (0-1)</label>
              <input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={minConfidence}
                onChange={(e) => setMinConfidence(e.target.value)}
                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Fallback Route</label>
              <select
                value={fallbackRoute}
                onChange={(e) => setFallbackRoute(e.target.value)}
                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
              >
                {(embeddingConfig?.routes || [])
                  .filter(
                    (r) =>
                      r.name === embeddingConfig?.fallback_route ||
                      (Array.isArray(r.examples) && r.examples.length > 0)
                  )
                  .map((r) => (
                  <option key={r.name} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 flex justify-end pt-1">
              <button type="submit" className="px-5 py-2 text-sm bg-black text-white dark:bg-white dark:text-black rounded-md font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors">
                Save Routing Controls
              </button>
            </div>
          </form>
        </div>

        {/* Add route */}
        <div className="bg-white dark:bg-[#1A1A1A] p-5 rounded-lg border border-gray-200 dark:border-gray-800 shadow-sm mb-6">
          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4 uppercase tracking-wider">
            Add New Route
          </h4>
          <form onSubmit={addEmbeddingRoute} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Route Name</label>
                <input
                  value={newRoute.name}
                  onChange={(e) => setNewRoute((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. billing_support"
                  required
                  className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Action Type</label>
                <select
                  value={newRoute.actionType}
                  onChange={(e) => setNewRoute((p) => ({ ...p, actionType: e.target.value }))}
                  className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                >
                  <option value="prompt_injection">prompt_injection</option>
                  <option value="tool_call">tool_call</option>
                  <option value="workflow_run">workflow_run</option>
                  <option value="admin_action">admin_action</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
              <input
                value={newRoute.description}
                onChange={(e) => setNewRoute((p) => ({ ...p, description: e.target.value }))}
                required
                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Examples (one per line)</label>
              <textarea
                value={newRoute.examplesText}
                onChange={(e) => setNewRoute((p) => ({ ...p, examplesText: e.target.value }))}
                rows={3}
                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none resize-none"
              />
            </div>

            {newRoute.actionType === 'prompt_injection' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Prompt Position</label>
                  <select
                    value={newRoute.promptPosition}
                    onChange={(e) => setNewRoute((p) => ({ ...p, promptPosition: e.target.value }))}
                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                  >
                    <option value="top">top</option>
                    <option value="last">last</option>
                    <option value="all">all</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">System Prompt</label>
                  <textarea
                    value={newRoute.systemPrompt}
                    onChange={(e) => setNewRoute((p) => ({ ...p, systemPrompt: e.target.value }))}
                    rows={3}
                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none resize-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1 flex items-center gap-2">
                       <input 
                         type="checkbox" 
                         checked={newRoute.use_rag} 
                         onChange={(e) => setNewRoute(p => ({ ...p, use_rag: e.target.checked }))}
                         className="rounded bg-[#222] border-gray-700"
                       />
                       Enable RAG Vector Retrieval
                    </label>
                  </div>
                  {newRoute.use_rag && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Target Knowledge Entity</label>
                      <select 
                        required
                        value={newRoute.entity_id} 
                        onChange={(e) => setNewRoute(p => ({ ...p, entity_id: e.target.value }))}
                        className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white"
                      >
                         <option value="">Select Entity Scope...</option>
                         {entities.map(ent => <option key={ent.id} value={ent.id}>{ent.name}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            {newRoute.actionType === 'tool_call' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Tool Name</label>
                  <input
                    value={newRoute.toolName}
                    onChange={(e) => setNewRoute((p) => ({ ...p, toolName: e.target.value }))}
                    required
                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Endpoint</label>
                  <input
                    value={newRoute.endpoint}
                    onChange={(e) => setNewRoute((p) => ({ ...p, endpoint: e.target.value }))}
                    required
                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Tags (comma separated, optional)</label>
              <input
                value={newRoute.tagsText}
                onChange={(e) => setNewRoute((p) => ({ ...p, tagsText: e.target.value }))}
                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" className="px-5 py-2 text-sm bg-black text-white dark:bg-white dark:text-black rounded-md font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors">
                Add Route
              </button>
            </div>
          </form>
        </div>

        {/* Routes table */}
        <div className="bg-white dark:bg-[#1A1A1A] rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Routes</h4>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {embeddingConfig?.routes?.length || 0} items
            </span>
          </div>

          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {(embeddingConfig?.routes || []).length === 0 ? (
              <li className="px-6 py-8 text-center text-sm text-gray-500">No routes configured.</li>
            ) : (
              (embeddingConfig?.routes || []).map((r) => {
                const isEditing = editingRouteId === r.name;
                return (
                  <li key={r.name} className="p-5 hover:bg-gray-50 dark:hover:bg-[#222] transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-[#111] border border-gray-200 dark:border-gray-700">
                            {r.name}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                            {r.action?.type || 'action'}
                          </span>
                        </div>

                        {!isEditing ? (
                          <>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white mb-1">{r.description}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400 font-mono leading-relaxed whitespace-pre-wrap">
                              {(r.examples || []).join('\n')}
                            </p>
                            {r.action?.type === 'prompt_injection' && (
                              <>
                                <p className="text-xs mt-2 text-gray-500 dark:text-gray-400">
                                  prompt_position: <span className="font-mono">{r.action?.prompt_position || 'top'}</span>
                                </p>
                                {r.action?.use_rag && (
                                  <p className="text-xs mt-1 text-emerald-500 font-medium">
                                    + RAG Vector Search [Entity ID: {r.action.entity_id}]
                                  </p>
                                )}
                              </>
                            )}
                          </>
                        ) : (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
                              <input
                                value={editingRoute.description}
                                onChange={(e) => setEditingRoute((p) => ({ ...p, description: e.target.value }))}
                                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">Action Type</label>
                              <select
                                value={editingRoute.actionType}
                                onChange={(e) => setEditingRoute((p) => ({ ...p, actionType: e.target.value }))}
                                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                              >
                                <option value="prompt_injection">prompt_injection</option>
                                <option value="tool_call">tool_call</option>
                                <option value="workflow_run">workflow_run</option>
                                <option value="admin_action">admin_action</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">Examples (one per line)</label>
                              <textarea
                                value={editingRoute.examplesText}
                                onChange={(e) => setEditingRoute((p) => ({ ...p, examplesText: e.target.value }))}
                                rows={3}
                                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none resize-none"
                              />
                            </div>

                            {editingRoute.actionType === 'prompt_injection' && (
                              <>
                                <div>
                                  <label className="block text-xs font-medium text-gray-500 mb-1">Prompt Position</label>
                                  <select
                                    value={editingRoute.promptPosition}
                                    onChange={(e) => setEditingRoute((p) => ({ ...p, promptPosition: e.target.value }))}
                                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                                  >
                                    <option value="top">top</option>
                                    <option value="last">last</option>
                                    <option value="all">all</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-500 mb-1">System Prompt</label>
                                  <textarea
                                    value={editingRoute.systemPrompt}
                                    onChange={(e) => setEditingRoute((p) => ({ ...p, systemPrompt: e.target.value }))}
                                    rows={3}
                                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none resize-none"
                                  />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1 flex items-center gap-2">
                                       <input 
                                         type="checkbox" 
                                         checked={editingRoute.use_rag} 
                                         onChange={(e) => setEditingRoute(p => ({ ...p, use_rag: e.target.checked }))}
                                         className="rounded bg-[#222] border-gray-700"
                                       />
                                       Enable RAG Vector Retrieval
                                    </label>
                                  </div>
                                  {editingRoute.use_rag && (
                                    <div>
                                      <label className="block text-xs font-medium text-gray-500 mb-1">Target Knowledge Entity</label>
                                      <select 
                                        required
                                        value={editingRoute.entity_id} 
                                        onChange={(e) => setEditingRoute(p => ({ ...p, entity_id: e.target.value }))}
                                        className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white"
                                      >
                                         <option value="">Select Entity Scope...</option>
                                         {entities.map(ent => <option key={ent.id} value={ent.id}>{ent.name}</option>)}
                                      </select>
                                    </div>
                                  )}
                                </div>
                              </>
                            )}

                            {editingRoute.actionType === 'tool_call' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-medium text-gray-500 mb-1">Tool Name</label>
                                  <input
                                    value={editingRoute.toolName}
                                    onChange={(e) => setEditingRoute((p) => ({ ...p, toolName: e.target.value }))}
                                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-500 mb-1">Endpoint</label>
                                  <input
                                    value={editingRoute.endpoint}
                                    onChange={(e) => setEditingRoute((p) => ({ ...p, endpoint: e.target.value }))}
                                    className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                                  />
                                </div>
                              </div>
                            )}

                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">Tags (comma separated)</label>
                              <input
                                value={editingRoute.tagsText}
                                onChange={(e) => setEditingRoute((p) => ({ ...p, tagsText: e.target.value }))}
                                className="w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex-shrink-0 flex flex-col gap-2 items-end">
                        {!isEditing ? (
                          <>
                            <button
                              className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 dark:text-blue-300"
                              onClick={() => beginEditRoute(r)}
                            >
                              Edit
                            </button>
                            <button
                              className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-400"
                              onClick={() => deleteEmbeddingRoute(r.name)}
                            >
                              Delete
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors bg-black hover:bg-gray-800 text-white dark:bg-white dark:hover:bg-gray-200 dark:text-black"
                              onClick={saveEditedRoute}
                            >
                              Save
                            </button>
                            <button
                              className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-[#222] dark:hover:bg-[#111] dark:text-gray-200"
                              onClick={cancelEditRoute}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TemplateManagement;
