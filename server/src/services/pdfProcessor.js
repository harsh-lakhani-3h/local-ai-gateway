const fs = require('fs');
const pdf = require('pdf-parse');
const axios = require('axios');

// Basic text chunking function
function chunkText(text, maxChars = 2000) {
    // Split on sentence boundaries roughly
    const sentences = text.split(/(?<=[.?!])\s+/);
    const chunks = [];
    let currentChunk = "";

    for (const sentence of sentences) {
        if ((currentChunk.length + sentence.length) > maxChars && currentChunk.length > 0) {
            chunks.push(currentChunk.trim());
            currentChunk = "";
        }
        currentChunk += sentence + " ";
    }
    if (currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
    }
    return chunks;
}

const embeddingsBaseUrl = process.env.EMBEDDINGS_API_URL || "http://localhost:8001";

/**
 * Process a PDF file, chunk it, embed it, and store in DB
 */
async function processDocument(filePath, projectId = null, docId = null) {
    try {
        const dataBuffer = fs.readFileSync(filePath);
        // Extract text
        const data = await pdf(dataBuffer);
        const text = data.text;

        // Chunk text
        const chunks = chunkText(text);

        if (docId == null) {
            throw new Error('docId is required so Chroma chunks match SQL documents.id');
        }

        // Push chunks to Python RAG Vector Store
        console.log(`[pdfProcessor] Sending ${chunks.length} chunks to Python Chroma Vector DB...`);
        await axios.post(`${embeddingsBaseUrl}/api/rag/add`, {
            texts: chunks,
            entity_id: projectId,
            doc_id: docId
        });

        console.log(`[pdfProcessor] RAG Add Success.`);
        return { success: true, count: chunks.length };
    } catch (err) {
        console.error("Error processing document:", err);
        throw err;
    }
}

module.exports = {
    processDocument,
    chunkText
};
