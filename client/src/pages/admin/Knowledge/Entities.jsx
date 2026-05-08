import React, { useState, useEffect } from 'react';
import API from '../../../api';
import { NavLink } from 'react-router-dom';

const Entities = () => {
    const [entities, setEntities] = useState([]);
    const [name, setName] = useState('');
    const [type, setType] = useState('ORGANIZATION');
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');

    const fetchEntities = async () => {
        try {
            const res = await API.get('/api/entities');
            setEntities(res.data);
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        fetchEntities();
    }, []);

    const createEntity = async (e) => {
        e.preventDefault();
        try {
            await API.post('/api/entities', { name, type });
            setName('');
            fetchEntities();
        } catch(e) { console.error("Create failed"); }
    };

    const toggleStatus = async (id, currentStatus) => {
        await API.patch(`/api/entities/${id}`, { is_active: !currentStatus });
        fetchEntities();
    };

    const deleteEntity = async (id) => {
        if (!window.confirm("Delete this Knowledge Entity and all associated Documents?")) return;
        await API.delete(`/api/entities/${id}`);
        fetchEntities();
    };

    const startRename = (ent) => {
        setEditingId(ent.id);
        setEditName(ent.name);
    };

    const cancelRename = () => {
        setEditingId(null);
        setEditName('');
    };

    const saveRename = async (id) => {
        const trimmed = editName.trim();
        if (!trimmed) return;
        try {
            await API.patch(`/api/entities/${id}`, { name: trimmed });
            cancelRename();
            fetchEntities();
        } catch (err) {
            console.error('Rename failed', err);
        }
    };

    return (
        <div className="space-y-6">
            <h2 className="text-xl font-bold dark:text-white">Knowledge Entities</h2>
            <form onSubmit={createEntity} className="flex gap-4 p-4 border rounded-md dark:border-gray-800">
                <input required value={name} onChange={e => setName(e.target.value)} placeholder="Name (e.g. HR Department)" className="border p-2 rounded w-full dark:bg-[#111] dark:border-gray-700 dark:text-white" />
                <select value={type} onChange={e => setType(e.target.value)} className="border p-2 rounded dark:bg-[#111] dark:border-gray-700 dark:text-white">
                    <option value="ORGANIZATION">Organization</option>
                    <option value="PERSON">Person</option>
                </select>
                <button type="submit" className="bg-black text-white dark:bg-white dark:text-black font-medium px-4 py-2 rounded">Create</button>
            </form>

            <table className="w-full text-left border dark:border-gray-800 dark:text-gray-200">
                <thead><tr className="border-b dark:border-gray-800 bg-gray-50 dark:bg-[#111] text-sm"><th className="p-3">Name</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                    {entities.map(ent => (
                        <tr key={ent.id} className="border-b dark:border-gray-800">
                            <td className="p-3 font-medium">
                                {editingId === ent.id ? (
                                    <div className="flex flex-wrap gap-2 items-center">
                                        <input
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            className="border p-1.5 rounded min-w-[12rem] dark:bg-[#111] dark:border-gray-700 dark:text-white"
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') saveRename(ent.id);
                                                if (e.key === 'Escape') cancelRename();
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => saveRename(ent.id)}
                                            className="text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 font-semibold underline"
                                        >
                                            Save
                                        </button>
                                        <button
                                            type="button"
                                            onClick={cancelRename}
                                            className="text-sm text-gray-500 hover:text-black dark:hover:text-white underline"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <span className="inline-flex flex-wrap items-center gap-2">
                                        {ent.name}
                                        <button
                                            type="button"
                                            onClick={() => startRename(ent)}
                                            className="text-xs text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 underline font-semibold"
                                        >
                                            Rename
                                        </button>
                                    </span>
                                )}
                            </td>
                            <td className="text-sm">{ent.type}</td>
                            <td><span className={`px-2 py-1 text-[10px] uppercase font-bold tracking-wider rounded ${ent.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>{ent.is_active ? 'Active' : 'Disabled'}</span></td>
                            <td className="flex flex-wrap gap-3 p-3 items-center">
                                <NavLink to={`/admin/knowledge/upload?entity_id=${ent.id}`} className="text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 font-semibold underline">Upload Info</NavLink>
                                <NavLink to={`/admin/knowledge/documents?entity_id=${ent.id}`} className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 underline">Docs</NavLink>
                                <button onClick={() => toggleStatus(ent.id, ent.is_active)} className="text-sm text-gray-500 hover:text-black dark:hover:text-white underline">{ent.is_active ? 'Disable' : 'Enable'}</button>
                                <button onClick={() => deleteEntity(ent.id)} className="text-sm text-red-500 hover:text-red-700 underline">Delete</button>
                            </td>
                        </tr>
                    ))}
                    {entities.length === 0 && (
                        <tr><td colSpan="4" className="text-center p-6 text-gray-500">No entities created yet.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};
export default Entities;
