// =========================================================================
// CHAT STREAM CONTROLLER (The Engine)
// Handles Node routing, context history bridging, and live streaming!
// =========================================================================

const axios = require('axios');
const ChatSession = require('../models/ChatSession');
const ChatMessage = require('../models/ChatMessage');
const NodeConfig = require('../models/NodeConfig');
const KnowledgeEntity = require('../models/KnowledgeEntity');

/** Short single-line preview for server logs (RAG verification). */
function ragLogPreview(text, maxLen = 500) {
    if (!text || typeof text !== 'string') return '(empty)';
    const single = text.replace(/\s+/g, ' ').trim();
    return single.length > maxLen ? `${single.slice(0, maxLen)}…` : single;
}

/** Positive integer entity id from body/config, or null if missing/invalid. */
function parseEntityId(raw) {
    if (raw === '' || raw === undefined || raw === null) return null;
    const n = Number.parseInt(String(raw), 10);
    return Number.isInteger(n) && n > 0 ? n : null;
}

function normalizeTitle(rawTitle) {
    if (!rawTitle || typeof rawTitle !== 'string') return 'New Chat';
    const cleaned = rawTitle
        .replace(/<\|[^>]+?\|>/g, ' ')
        .replace(/[\r\n]+/g, ' ')
        .replace(/["'`]/g, '')
        .replace(/[^\w\s-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!cleaned) return 'New Chat';
    return cleaned.split(' ').slice(0, 4).join(' ');
}

async function generateChatTitleFromNode(node, userQuery, assistantReply) {
    let urlHost = node.host;
    if (!urlHost.startsWith('http://') && !urlHost.startsWith('https://')) {
        urlHost = `http://${urlHost}`;
    }
    const targetUrl = `${urlHost}:${node.port}/v1/chat/completions`;
    const summaryPrompt = [
        'Generate a 3-4 word chat title.',
        'Output only title words, no punctuation.',
        `User query: ${userQuery}`,
        `Assistant response: ${assistantReply || ''}`
    ].join('\n');

    console.log(`[TitleGen] Requesting title from node ${node.model_name} @ ${targetUrl}`);
    const response = await axios.post(targetUrl, {
        model: node.model_name,
        stream: false,
        messages: [{ role: 'user', content: summaryPrompt }],
        max_tokens: 16,
        temperature: 0.2
    });

    const candidate = response.data?.choices?.[0]?.message?.content || '';
    console.log(`[TitleGen] Raw model title: "${candidate}"`);
    return normalizeTitle(candidate);
}

exports.streamChat = async (req, res, next) => {
    const requestedModelName = req.body?.modelName;

    try {
        const { sessionId, modelName, message } = req.body;

        if (!message) {
            require('fs').appendFileSync('/tmp/err.log', `\n[400 ERROR] message is required but got ${JSON.stringify(req.body)}\n`);
            return res.status(400).json({ error: "Message is required!" });
        }

        // --- Entity / personality mode: same session + DB history as normal chat ---
        const personalityEntityId = parseEntityId(req.body.context_entity_id);
        const isPersonalityMode = personalityEntityId !== null;

        let currentSessionId = sessionId;

        if (!currentSessionId) {
            const firstWords = message.trim().split(/\s+/).slice(0, 4).join(' ');
            const newTitle = firstWords ? firstWords + '...' : 'New Chat';

            const newSession = await ChatSession.create({
                user_id: req.user.id,
                title: newTitle
            });
            currentSessionId = newSession.id;
        }

        const session = await ChatSession.findOne({ where: { id: currentSessionId, user_id: req.user.id } });
        if (!session) {
            return res.status(403).json({ error: "Unauthorized or Invalid Session ID" });
        }

        // 2. LOAD BALANCER & ROUTING
        const queryFilter = { is_online: true };
        if (modelName) queryFilter.model_name = modelName;

        const availableNodes = await NodeConfig.findAll({ where: queryFilter });
        if (availableNodes.length === 0) {
            let errorMessage = 'No model nodes are available right now.';
            if (modelName) {
                const anyConfiguredNode = await NodeConfig.findOne({ where: { model_name: modelName } });
                errorMessage = anyConfiguredNode
                    ? `Model "${modelName}" is turned OFF by admin.`
                    : `Model "${modelName}" is unavailable right now.`;
            }
            console.log(`[Stream] ${errorMessage}`);
            return res.status(503).json({ error: errorMessage });
        }

        // Pick random node (simple load balancing)
        const selectedNode = availableNodes[Math.floor(Math.random() * availableNodes.length)];
        console.log(`[Stream] Selected node ${selectedNode.model_name} at ${selectedNode.host}:${selectedNode.port}`);

        let urlHost = selectedNode.host;
        if (!urlHost.startsWith('http://') && !urlHost.startsWith('https://')) urlHost = `http://${urlHost}`;
        const targetUrl = `${urlHost}:${selectedNode.port}/v1/chat/completions`;

        // 3. MEMORY & CONTEXT BUILDING
        const history = await ChatMessage.findAll({
            where: { session_id: currentSessionId },
            order: [['created_at', 'ASC']]
        });
        const isFirstTurn = history.length === 0;

        const messagesPayload = [];

        // Prior turns (saved after each reply) — include for entity/RAG chats too
        history.forEach((msg) => messagesPayload.push({ role: msg.role, content: msg.content }));
        messagesPayload.push({ role: 'user', content: message });

        // 4. SEMANTIC ROUTER (skip if personality mode)
        const semanticAction = isPersonalityMode ? null : req.semanticAction;
        if (!isPersonalityMode && semanticAction?.type === 'prompt_injection' && req.semanticSystemPrompt) {
            const promptPosition = req.semanticPromptPosition || 'top';
            if (promptPosition === 'top') messagesPayload.unshift({ role: 'system', content: req.semanticSystemPrompt });
            else if (promptPosition === 'last') messagesPayload.push({ role: 'system', content: req.semanticSystemPrompt });
            else if (promptPosition === 'all') {
                messagesPayload.unshift({ role: 'system', content: req.semanticSystemPrompt });
                messagesPayload.push({ role: 'system', content: req.semanticSystemPrompt });
            }
        } else if (!isPersonalityMode && semanticAction?.type === 'tool_call') {
            messagesPayload.unshift({
                role: 'system',
                content: `Route selected: tool_call (${semanticAction.tool_name || 'tool'}). Use tool-aware response behavior.`
            });
        }

        // 5. RAG INJECTION
        const embeddingsBaseUrl = process.env.EMBEDDINGS_API_URL || "http://localhost:8001";

        if (isPersonalityMode) {
            try {
                const entity = await KnowledgeEntity.findByPk(personalityEntityId);
                if (!entity || !entity.is_active) throw new Error("Invalid or inactive personality entity.");

                const ragRes = await axios.post(`${embeddingsBaseUrl}/api/rag/query`, {
                    query: message,
                    entity_id: personalityEntityId,
                    top_k: 6 // top 6 chunks
                });

                const docs = ragRes.data.chunks || [];
                const joined = docs.slice(0, 6).join('\n\n');
                console.log(
                    `[Personality RAG] entity="${entity.name}" id=${personalityEntityId} chunks=${docs.length} query=${ragLogPreview(message, 120)}`
                );
                if (docs.length > 0) {
                    console.log('[Personality RAG] context_preview=', ragLogPreview(joined));
                    const context = joined;
                    messagesPayload.unshift({
                        role: "system",
                        content: `
You are an AI representing this entity.
Answer ONLY from the provided context(STRICT).
Do NOT use outside knowledge(STRICT).
Formate your answer using bullet points and paragraphs according to question expaction.
If answer is not found or all context is irrelevant, CLEARLY SAY "I don't know".

Context:
${context}

You are an AI representing this entity.
Answer ONLY from the provided context(STRICT).
Do NOT use outside knowledge(STRICT).
Formate your answer using bullet points and paragraphs according to question expaction.
If answer is not found or all context is irrelevant, CLEARLY SAY "I don't know".

`
                    });
                } else {
                    console.log('[Personality RAG] no chunks returned — injecting entity-only system prompt (no corpus excerpts)');
                    messagesPayload.unshift({
                        role: 'system',
                        content: `You are an AI representing the knowledge entity "${entity.name}" (type: ${entity.type}). No knowledge-base excerpts matched this question in the vector store. Do not invent facts about this entity's documents. Say clearly that nothing relevant was found in this entity's knowledge base, and only answer general clarification questions that do not require private corpus details.`
                    });
                }
            } catch (err) {
                console.error("[Personality RAG Error]", err.message);
            }
        } else {
            const routeData = semanticAction || {};
            const targetEntityId = parseEntityId(req.body.context_entity_id) ?? parseEntityId(routeData.entity_id);
            if (routeData.use_rag && targetEntityId) {
                try {
                    const entity = await KnowledgeEntity.findByPk(targetEntityId);
                    if (!entity || !entity.is_active) throw new Error("Access denied: Entity inactive.");

                    const ragRes = await axios.post(`${embeddingsBaseUrl}/api/rag/query`, {
                        query: message,
                        entity_id: targetEntityId
                    });

                    const docs = ragRes.data.chunks || [];
                    const joined = docs.join('\n\n');
                    console.log(
                        `[Semantic RAG] entity="${entity.name}" id=${targetEntityId} chunks=${docs.length} query=${ragLogPreview(message, 120)}`
                    );
                    if (docs.length > 0) {
                        console.log('[Semantic RAG] context_preview=', ragLogPreview(joined));
                        const context = joined;
                        messagesPayload.unshift({
                            role: "system",
                            content: `Use the following context:\n\n${context}\n\nIf not found, say "I don't know"`
                        });
                    } else {
                        console.log('[Semantic RAG] no chunks returned');
                    }
                } catch (err) {
                    console.error("[RAG Error]", err.message);
                }
            }
        }

        // 6. SSE SETUP
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const sessionTitle = session ? session.title : (message.trim().split(/\s+/).slice(0, 4).join(' ') + '...');
        res.write(`event: session\ndata: ${JSON.stringify({ sessionId: currentSessionId, title: sessionTitle, userMessageId: null })}\n\n`);

        const abortController = new AbortController();
        req.on('close', () => {
            console.log('Client closed connection. Aborting LLM request...');
            abortController.abort();
        });

        // 7. CALL AI NODE
        const response = await axios({
            method: 'post',
            url: targetUrl,
            data: {
                model: selectedNode.model_name,
                messages: messagesPayload,
                stream: true
            },
            responseType: 'stream',
            signal: abortController.signal
        });

        let fullAiResponse = "";
        let hasAssistantReply = false;

        response.data.on('data', (chunk) => {
            const chunkString = chunk.toString();
            const lines = chunkString.split('\n').filter(line => line.trim() !== '');
            for (const line of lines) {
                if (line.replace(/^data: /, '') === '[DONE]') break;
                if (line.startsWith('data: ')) {
                    try {
                        const parsedData = JSON.parse(line.replace(/^data: /, ''));
                        const textDelta = parsedData.choices[0]?.delta?.content || "";
                        if (textDelta !== "") {
                            hasAssistantReply = true;
                            fullAiResponse += textDelta;
                            res.write(`data: ${JSON.stringify({ content: textDelta })}\n\n`);
                        }
                    } catch (e) { }
                }
            }
        });

        response.data.on('end', async () => {
            if (!hasAssistantReply || !fullAiResponse.trim()) {
                console.log(`[Stream] No assistant reply for session ${currentSessionId}.`);
                if (isFirstTurn) await ChatSession.destroy({ where: { id: currentSessionId, user_id: req.user.id } });
                res.write(`event: error\ndata: ${JSON.stringify({ error: 'Model is unavailable right now.' })}\n\n`);
                return res.end();
            }

            const savedUserMsg = await ChatMessage.create({
                session_id: currentSessionId,
                role: 'user',
                content: message
            });

            const savedAssistantMsg = await ChatMessage.create({
                session_id: currentSessionId,
                role: 'assistant',
                content: fullAiResponse
            });

            if (isFirstTurn) {
                try {
                    const shortTitle = await generateChatTitleFromNode(selectedNode, message, fullAiResponse);
                    await session.update({ title: shortTitle });
                    res.write(`event: sessionTitle\ndata: ${JSON.stringify({ sessionId: currentSessionId, title: shortTitle })}\n\n`);
                } catch (err) {
                    const fallbackTitle = normalizeTitle(message);
                    console.error(`[TitleGen] Failed to generate title: ${err.message}. Using fallback "${fallbackTitle}"`);
                    await session.update({ title: fallbackTitle });
                    res.write(`event: sessionTitle\ndata: ${JSON.stringify({ sessionId: currentSessionId, title: fallbackTitle })}\n\n`);
                }
            }

            res.write(`event: done\ndata: ${JSON.stringify({ messageId: savedAssistantMsg.id, userMessageId: savedUserMsg.id })}\n\n`);
            res.end();
        });

        response.data.on('error', async (err) => {
            console.error("AI Node connection broke mid-stream.");
            if (isFirstTurn && !hasAssistantReply) await ChatSession.destroy({ where: { id: currentSessionId, user_id: req.user.id } });
            res.write(`event: error\ndata: ${JSON.stringify({ error: err.message })}\n\n`);
            res.end();
        });

    } catch (error) {
        const isConnectionRefused = error.code === 'ECONNREFUSED';
        if (error.response) {
            console.error("LLM Server HTTP Error:", error.response.status, error.response.data);
            if (!res.headersSent) return res.status(error.response.status).json({ error: "LLM Node refused stream connection." });
        } else if (isConnectionRefused) {
            const offlineError = requestedModelName ? `Model "${requestedModelName}" is offline right now.` : 'Selected model node is offline right now.';
            console.error(`[Stream] LLM node connection refused: ${error.message}`);
            if (!res.headersSent) return res.status(503).json({ error: offlineError });
            res.write(`event: error\ndata: ${JSON.stringify({ error: offlineError })}\n\n`);
            return res.end();
        } else {
            console.error("Critical Stream Initialization Error:", error.message);
        }

        if (!res.headersSent) next(error);
        else {
            res.write(`event: error\ndata: ${JSON.stringify({ error: "Internal Server Stream Error. Please check node configuration." })}\n\n`);
            return res.end();
        }
    }
};