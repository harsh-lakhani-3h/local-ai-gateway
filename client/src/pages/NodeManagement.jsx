import React, { useEffect, useState } from 'react';
import API from '../api';

const apiErr = (e, fallback) =>
  e.response?.data?.message || e.response?.data?.error || fallback;

const NodeManagement = () => {
  const [nodes, setNodes] = useState([]);
  const [newNode, setNewNode] = useState({
    model_name: '',
    host: '',
    port: '',
    max_load_capacity: 10,
    supports_json_mode: false,
  });
  const [error, setError] = useState(null);
  const [togglingNodeId, setTogglingNodeId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchNodes();
  }, []);

  const fetchNodes = async () => {
    try {
      const { data } = await API.get('/api/nodes');
      setNodes(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setNewNode((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const addNode = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await API.post('/api/nodes', newNode);
      setNewNode({ model_name: '', host: '', port: '', max_load_capacity: 10, supports_json_mode: false });
      fetchNodes();
    } catch (e) {
      setError(apiErr(e, 'Failed to add node'));
    }
  };

  const toggleNodeStatus = async (node) => {
    setError(null);
    setTogglingNodeId(node.id);
    try {
      const nextStatus = !node.is_online;
      await API.put(`/api/nodes/${node.id}/status`, { is_online: nextStatus });
      setNodes((prev) =>
        prev.map((n) => (n.id === node.id ? { ...n, is_online: nextStatus } : n))
      );
    } catch (e) {
      setError(apiErr(e, 'Failed to update node status'));
    } finally {
      setTogglingNodeId(null);
    }
  };

  const startEdit = (node) => {
    setError(null);
    setEditingId(node.id);
    setEditDraft({
      model_name: node.model_name,
      host: node.host,
      port: String(node.port),
      max_load_capacity: node.max_load_capacity ?? 10,
      supports_json_mode: !!node.supports_json_mode,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft(null);
  };

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditDraft((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingId || !editDraft) return;
    setError(null);
    setSavingId(editingId);
    try {
      await API.patch(`/api/nodes/${editingId}`, {
        model_name: editDraft.model_name,
        host: editDraft.host,
        port: editDraft.port,
        max_load_capacity: editDraft.max_load_capacity,
        supports_json_mode: editDraft.supports_json_mode,
      });
      cancelEdit();
      fetchNodes();
    } catch (e) {
      setError(apiErr(e, 'Failed to update node'));
    } finally {
      setSavingId(null);
    }
  };

  const removeNode = async (node) => {
    if (
      !window.confirm(
        `Remove node "${node.model_name}" at ${node.host}:${node.port}? This cannot be undone.`
      )
    ) {
      return;
    }
    setError(null);
    setDeletingId(node.id);
    try {
      await API.delete(`/api/nodes/${node.id}`);
      if (editingId === node.id) cancelEdit();
      fetchNodes();
    } catch (e) {
      setError(apiErr(e, 'Failed to delete node'));
    } finally {
      setDeletingId(null);
    }
  };

  const inputClass =
    'w-full p-2 text-sm rounded-md bg-white border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none';

  return (
    <div className="max-w-4xl mx-auto w-full">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Active Nodes</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage connected language models and clusters.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 text-sm rounded-md border border-red-200 dark:border-red-800/50">
          {error}
        </div>
      )}

      {/* Add Node Form */}
      <div className="bg-white dark:bg-[#1A1A1A] p-5 rounded-lg border border-gray-200 dark:border-gray-800 shadow-sm mb-8">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4 uppercase tracking-wider">Deploy New Node</h3>
        <form onSubmit={addNode} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Model Name</label>
            <input
              name="model_name"
              placeholder="e.g. gpt-4"
              required
              className={inputClass}
              value={newNode.model_name}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Host Protocol & URL</label>
            <input
              name="host"
              placeholder="http://localhost"
              required
              className={inputClass}
              value={newNode.host}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Port</label>
            <input
              name="port"
              placeholder="11434"
              required
              className={inputClass}
              value={newNode.port}
              onChange={handleChange}
            />
          </div>
          <button type="submit" className="w-full px-4 py-2 text-sm bg-black text-white dark:bg-white dark:text-black rounded-md font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors">
            Register Node
          </button>

          <div className="col-span-full flex gap-6 mt-2">
            <label className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300">
              <span className="font-medium text-xs text-gray-500">Max Capacity</span>
              <input
                name="max_load_capacity"
                type="number"
                min="1"
                className="w-16 p-1 text-center text-sm rounded bg-gray-50 border border-gray-300 dark:bg-[#222] dark:border-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-black dark:focus:ring-white outline-none"
                value={newNode.max_load_capacity}
                onChange={handleChange}
              />
            </label>
            <label className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                name="supports_json_mode"
                className="rounded border-gray-300 text-black focus:ring-black dark:border-gray-700 dark:bg-[#222] dark:checked:bg-white dark:focus:ring-white cursor-pointer"
                checked={newNode.supports_json_mode}
                onChange={handleChange}
              />
              <span className="font-medium text-xs text-gray-500">Supports JSON Output</span>
            </label>
          </div>
        </form>
      </div>

      {/* Nodes Table */}
      <div className="bg-white dark:bg-[#1A1A1A] rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left table-auto">
            <thead className="bg-gray-50 py-2 dark:bg-[#111111] text-xs uppercase tracking-wider text-gray-500 font-semibold border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="px-6 py-3">Model Engine</th>
                <th className="px-6 py-3">Host : Port</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
                <th className="px-6 py-3 text-right">Added By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {nodes.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-sm text-gray-500">
                    No nodes registered.
                  </td>
                </tr>
              ) : (
                nodes.map((node) => (
                  <React.Fragment key={node.id}>
                    {editingId === node.id && editDraft ? (
                      <tr className="bg-gray-50 dark:bg-[#151515]">
                        <td className="px-6 py-4" colSpan="5">
                          <form onSubmit={saveEdit} className="space-y-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Edit node</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Model Name</label>
                                <input
                                  name="model_name"
                                  required
                                  className={inputClass}
                                  value={editDraft.model_name}
                                  onChange={handleEditChange}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Host</label>
                                <input
                                  name="host"
                                  required
                                  className={inputClass}
                                  value={editDraft.host}
                                  onChange={handleEditChange}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Port</label>
                                <input
                                  name="port"
                                  required
                                  className={inputClass}
                                  value={editDraft.port}
                                  onChange={handleEditChange}
                                />
                              </div>
                              <div className="flex items-end gap-2 flex-wrap">
                                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                  <span className="text-xs text-gray-500">Max cap.</span>
                                  <input
                                    name="max_load_capacity"
                                    type="number"
                                    min="1"
                                    className="w-16 p-1.5 text-sm rounded border border-gray-300 dark:border-gray-700 dark:bg-[#222] dark:text-white"
                                    value={editDraft.max_load_capacity}
                                    onChange={handleEditChange}
                                  />
                                </label>
                                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                  <input
                                    type="checkbox"
                                    name="supports_json_mode"
                                    checked={editDraft.supports_json_mode}
                                    onChange={handleEditChange}
                                    className="rounded border-gray-300 dark:border-gray-700 dark:bg-[#222] cursor-pointer"
                                  />
                                  <span className="text-xs text-gray-500">JSON mode</span>
                                </label>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="submit"
                                disabled={savingId === node.id}
                                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-black text-white dark:bg-white dark:text-black disabled:opacity-50"
                              >
                                {savingId === node.id ? 'Saving…' : 'Save'}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                disabled={savingId === node.id}
                                className="px-3 py-1.5 text-xs font-semibold rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </td>
                      </tr>
                    ) : (
                      <tr className="hover:bg-gray-50 dark:hover:bg-[#222] transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100">{node.model_name}</td>
                        <td className="px-6 py-4 text-sm text-gray-500 font-mono">
                          {node.host}:{node.port}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                              node.is_online
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                            }`}
                          >
                            {node.is_online ? 'Online' : 'Offline'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => toggleNodeStatus(node)}
                              disabled={togglingNodeId === node.id || deletingId === node.id}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                                node.is_online
                                  ? 'bg-gray-900 text-white hover:bg-black dark:bg-gray-100 dark:text-black dark:hover:bg-white'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              } ${togglingNodeId === node.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                            >
                              {togglingNodeId === node.id
                                ? 'Updating...'
                                : node.is_online
                                  ? 'Set Offline'
                                  : 'Set Online'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(node)}
                              disabled={deletingId === node.id || togglingNodeId === node.id}
                              className="px-3 py-1.5 text-xs font-semibold rounded-md border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#333] disabled:opacity-50"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeNode(node)}
                              disabled={deletingId === node.id || togglingNodeId === node.id}
                              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              {deletingId === node.id ? 'Deleting…' : 'Delete'}
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-right text-gray-500">System</td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default NodeManagement;
