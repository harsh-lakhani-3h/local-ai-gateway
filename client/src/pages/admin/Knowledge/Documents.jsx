import React, { useState, useEffect, useMemo } from 'react';
import API from '../../../api';
import { NavLink, useSearchParams } from 'react-router-dom';
import { KNOWLEDGE_ENTITY_STORAGE_KEY, resolveKnowledgeEntityId } from './knowledgeScope';

const Documents = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [entities, setEntities] = useState([]);
    const [documents, setDocuments] = useState([]);

    const entityIdForScope = useMemo(
        () => resolveKnowledgeEntityId(entities, searchParams),
        [entities, searchParams]
    );

    useEffect(() => {
        API.get('/api/entities').then(res => setEntities(res.data));
    }, []);

    useEffect(() => {
        const fromUrl = searchParams.get('entity_id');
        if (fromUrl && entities.some(e => String(e.id) === String(fromUrl))) {
            sessionStorage.setItem(KNOWLEDGE_ENTITY_STORAGE_KEY, String(fromUrl));
        }
    }, [searchParams, entities]);

    useEffect(() => {
        if (!entityIdForScope) return;
        API.get(`/api/documents?entity_id=${entityIdForScope}`).then(res => {
            setDocuments(res.data);
        });
    }, [entityIdForScope]);

    const deleteDoc = async (id) => {
        if(!window.confirm("Delete document from Vector DB?")) return;
        await API.delete(`/api/documents/${id}`);
        setDocuments(documents.filter(d => d.id !== id));
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold dark:text-white">Knowledge Documents</h2>
                <NavLink
                    to={entityIdForScope ? `/admin/knowledge/upload?entity_id=${entityIdForScope}` : '/admin/knowledge/upload'}
                    className="bg-indigo-600 text-white px-4 py-2 rounded font-medium hover:bg-indigo-700"
                >
                    Upload New
                </NavLink>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4 bg-gray-50 dark:bg-[#0B1730] p-4 rounded-lg border dark:border-gray-800">
                <label className="font-semibold text-sm shrink-0">Select Scope:</label>
                <select 
                    value={entityIdForScope} 
                    onChange={e => {
                        const id = e.target.value;
                        sessionStorage.setItem(KNOWLEDGE_ENTITY_STORAGE_KEY, id);
                        setSearchParams(id ? { entity_id: id } : {});
                    }}
                    className="w-full min-w-0 sm:w-auto sm:min-w-[12rem] max-w-full border p-2.5 sm:p-2 rounded dark:bg-black dark:text-white text-base sm:text-sm"
                >
                    {entities.map(e => <option key={e.id} value={e.id}>{e.name} ({e.type})</option>)}
                </select>
            </div>

            <table className="w-full text-left border dark:border-gray-800 dark:text-gray-200">
                <thead>
                    <tr className="border-b dark:border-gray-800 bg-gray-50 dark:bg-[#111] text-sm">
                        <th className="p-3">File Name</th>
                        <th>Type</th>
                        <th>Uploaded At</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {documents.map(doc => (
                        <tr key={doc.id} className="border-b dark:border-gray-800">
                            <td className="p-3 font-medium">{doc.file_name}</td>
                            <td className="text-sm">{doc.file_type}</td>
                            <td className="text-sm opacity-80">{new Date(doc.created_at).toLocaleDateString()}</td>
                            <td className="p-3">
                                <button onClick={() => deleteDoc(doc.id)} className="text-sm text-red-500 hover:text-red-700 underline">Delete</button>
                            </td>
                        </tr>
                    ))}
                    {documents.length === 0 && (
                        <tr><td colSpan="4" className="text-center p-6 text-gray-500">No documents indexed for this entity.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};
export default Documents;
