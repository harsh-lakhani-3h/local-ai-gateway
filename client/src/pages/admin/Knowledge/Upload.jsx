import React, { useState, useEffect, useMemo } from 'react';
import API from '../../../api';
import { useSearchParams } from 'react-router-dom';
import { FaUpload, FaSpinner, FaCheckCircle } from 'react-icons/fa';
import { KNOWLEDGE_ENTITY_STORAGE_KEY, resolveKnowledgeEntityId } from './knowledgeScope';

const Upload = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [entities, setEntities] = useState([]);
    const [file, setFile] = useState(null);
    const [status, setStatus] = useState('idle'); // idle, uploading, success, error
    const [result, setResult] = useState(null);

    const entityIdForScope = useMemo(
        () => resolveKnowledgeEntityId(entities, searchParams),
        [entities, searchParams]
    );

    useEffect(() => {
        API.get('/api/entities')
            .then(res => setEntities(res.data))
            .catch(e => console.error(e));
    }, []);

    useEffect(() => {
        const fromUrl = searchParams.get('entity_id');
        if (fromUrl && entities.some(e => String(e.id) === String(fromUrl))) {
            sessionStorage.setItem(KNOWLEDGE_ENTITY_STORAGE_KEY, String(fromUrl));
        }
    }, [searchParams, entities]);

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file || !entityIdForScope) return;
        
        setStatus('uploading');
        const formData = new FormData();
        formData.append('document', file);
        formData.append('entity_id', entityIdForScope);

        try {
            const res = await API.post('/api/documents/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setStatus('success');
            setResult(res.data);
            setFile(null);
        } catch(e) {
            console.error(e);
            setStatus('error');
        }
    };

    return (
        <div className="max-w-2xl bg-white dark:bg-[#111] p-6 rounded-xl border dark:border-gray-800 shadow-sm">
            <h2 className="text-2xl font-bold dark:text-white mb-6">Upload Document to Logic Pipeline</h2>
            
            <form onSubmit={handleUpload} className="space-y-6">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Assign to Entity</label>
                    <select 
                        required 
                        value={entityIdForScope} 
                        onChange={e => {
                            const id = e.target.value;
                            sessionStorage.setItem(KNOWLEDGE_ENTITY_STORAGE_KEY, id);
                            setSearchParams(id ? { entity_id: id } : {});
                        }} 
                        className="w-full min-w-0 min-h-[44px] border p-3 rounded-lg dark:bg-[#0B1730] dark:border-gray-700 dark:text-gray-100 text-base sm:text-sm"
                    >
                        <option value="" disabled>Select Organization / Person</option>
                        {entities.map(ent => (
                            <option key={ent.id} value={ent.id}>{ent.name} ({ent.type})</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Document File (PDF/TXT/MD)</label>
                    <input 
                        type="file" 
                        required
                        accept=".pdf,.txt,.md"
                        onChange={e => setFile(e.target.files[0])}
                        className="w-full border p-3 rounded-lg dark:bg-[#0B1730] dark:border-gray-700 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-gray-100 file:dark:bg-gray-800 file:dark:text-white"
                    />
                </div>

                <button 
                    type="submit" 
                    disabled={status === 'uploading' || !file}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-lg font-bold transition disabled:opacity-50"
                >
                    {status === 'uploading' ? <FaSpinner className="animate-spin" /> : <FaUpload />}
                    {status === 'uploading' ? 'Processing & Vectorizing...' : 'Upload & Embed into Database'}
                </button>
            </form>

            {status === 'success' && result && (
                <div className="mt-6 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50 rounded-lg flex items-start gap-3 text-emerald-800 dark:text-emerald-300">
                    <FaCheckCircle className="mt-1 flex-shrink-0" />
                    <div>
                        <p className="font-bold">Successfully Indexed into Vector Engine</p>
                        <p className="text-sm opacity-90">Chunks Created: {result.count}</p>
                        <ul className="text-xs list-disc list-inside mt-2 opacity-80">
                            <li>Text extracted correctly</li>
                            <li>Embedded via BAAI/bge-base-en</li>
                            <li>Stored in persistent Chroma DB</li>
                        </ul>
                    </div>
                </div>
            )}
            
            {status === 'error' && (
                <div className="mt-6 p-4 bg-red-50 text-red-600 rounded border border-red-200">
                    Upload or extraction failed. Check server logs.
                </div>
            )}
        </div>
    );
};
export default Upload;
