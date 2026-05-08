const KnowledgeEntity = require('../models/KnowledgeEntity');
const Document = require('../models/Document');
const pdfProcessor = require('../services/pdfProcessor');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });


exports.getEntities = async (req, res, next) => {
    try {
        const query = req.user.role === 'USER' ? { is_active: true } : {};
        const entities = await KnowledgeEntity.findAll({ where: query });
        res.json(entities);
    } catch (err) { next(err); }
};

exports.createEntity = async (req, res, next) => {
    try {
        const ent = await KnowledgeEntity.create({
            name: req.body.name,
            type: req.body.type || 'ORGANIZATION',
            created_by: req.user.id
        });
        res.status(201).json(ent);
    } catch (err) { next(err); }
};

exports.updateEntity = async (req, res, next) => {
    try {
        const ent = await KnowledgeEntity.findByPk(req.params.id);
        if (!ent) return res.status(404).json({ message: "Not found" });
        await ent.update(req.body);
        res.json(ent);
    } catch (err) { next(err); }
};

exports.deleteEntity = async (req, res, next) => {
    try {
        await KnowledgeEntity.destroy({ where: { id: req.params.id } });
        res.json({ message: "Deleted" });
    } catch (err) { next(err); }
};

// ----- Documents -----
exports.getDocuments = async (req, res, next) => {
    try {
        const entity_id = req.query.entity_id;
        const docs = await Document.findAll({ where: { entity_id } });
        res.json(docs);
    } catch (err) { next(err); }
};

const axios = require('axios');

function chromaVectorBaseUrl() {
    // Same Python process serves /api/embeddings, /api/rag/*, and DELETE /api/documents/:id
    const raw =
        process.env.EMBEDDINGS_API_URL ||
        'http://127.0.0.1:8001';
    return String(raw).replace(/\/$/, '');
}

exports.deleteDocument = async (req, res, next) => {
    try {
        const docId = req.params.id;

        // 1️⃣ Delete from main DB
        await Document.destroy({ where: { id: docId } });

        // 2️⃣ Delete from Chroma (Python embedding service: same host/port as EMBEDDINGS_API_URL unless CHROMA_API_URL overrides)
        try {
            const base = chromaVectorBaseUrl();
            const url = `${base}/api/documents/${encodeURIComponent(docId)}`;
            await axios.delete(url, { timeout: 30_000 });
            console.log(`[Chroma] Deleted document ${docId} via ${url}`);
        } catch (err) {
            console.error(`[Chroma] Failed to delete doc ${docId}: ${err.message}`);
        }

        res.json({ message: "Deleted" });
    } catch (err) {
        next(err);
    }
};

exports.uploadDocument = async (req, res, next) => {
    try {
        if (!req.file) throw new Error("No file uploaded");
        const entity_id = req.body.entity_id;
        if (!entity_id) throw new Error("Entity ID missing");

        const ext = path.extname(req.file.originalname).toLowerCase();

        console.log(`[knowledgeController] Processing uploaded file: ${req.file.originalname}`);

        // SQL row first so Chroma metadata doc_id matches documents.id for DELETE /api/documents/:id
        const doc = await Document.create({
            entity_id,
            file_name: req.file.originalname,
            file_type: ext === '.pdf' ? 'PDF' : ext === '.md' ? 'MARKDOWN' : 'TEXT'
        });

        const result = await pdfProcessor.processDocument(req.file.path, entity_id, doc.id);

        // Immediate cleanup of temporary storage payload
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

        res.json({ success: true, count: result.count, document: doc });
    } catch (err) { next(err); }
};
