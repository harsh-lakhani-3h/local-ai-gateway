// =========================================================================
// MAIN SERVER ENTRY POINT (Express.js & Sequelize)
// =========================================================================

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Middleware folder extraction!
const { errorHandler } = require('./middleware/errorMiddleware');

// Import our Sequelize connection Instead of raw 'db.js' pool
const sequelize = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const chatTemplateRoutes = require('./routes/chatTemplateRoutes');
const nodeRoutes = require('./routes/nodeRoutes');
const chatStreamRoutes = require('./routes/chatStreamRoutes');
const knowledgeRoutes = require('./routes/knowledgeRoutes');
const chatSessionRoutes = require('./routes/chatSessionRoutes');
const chatMessageRoutes = require('./routes/chatMessageRoutes');
const embeddingRoutesRoutes = require('./routes/embeddingRoutesRoutes');
const internalEmbeddingRoutes = require('./routes/internalEmbeddingRoutes');
const userRoutes = require('./routes/userRoutes');
const { loadRouteConfig } = require('./routeConfig');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: browsers send Origin as http://<host>:5173 (not 0.0.0.0). Reflect request origin so LAN + localhost work with cookies.
const corsOptions = {
    origin: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim())
        : true,
    credentials: true,
};

// -- 1. GLOBAL MIDDLEWARE --
const cookieParser = require('cookie-parser');
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());

// Request logging (helps debug LAN / proxy / CORS issues)
app.use((req, res, next) => {
    const origin = req.headers.origin;
    // Same-origin requests via Vite proxy often omit Origin; Referer still shows the app URL.
    const clientHint = origin || req.headers.referer || '—';
    console.log(`[HTTP] ${req.method} ${req.originalUrl}  client=${clientHint}`);
    next();
});

// -- 2. ROUTES --
app.use('/api/auth', authRoutes);
app.use('/api/chat-templates', chatTemplateRoutes);
app.use('/api/nodes', nodeRoutes);
app.use('/api/chat', chatStreamRoutes);
// Before /api knowledge mount: that router uses `protect` on all /api/* and would block this path.
app.use('/api/internal/embedding-routes', internalEmbeddingRoutes);
app.use('/api', knowledgeRoutes); // maps to /api/entities, /api/documents
app.use('/api/chat-sessions', chatSessionRoutes);
app.use('/api/chat-messages', chatMessageRoutes);
app.use('/api/embedding-routes', embeddingRoutesRoutes);
app.use('/api/users', userRoutes);

function resolveFrontendDistPath() {
    return path.resolve(__dirname, '../../client/dist');
}

const frontendDistPath = resolveFrontendDistPath();
if (fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
    console.log(`✅ Serving frontend from ${frontendDistPath}`);
    app.use(express.static(frontendDistPath));

    // SPA fallback: all non-API routes should render index.html
    app.get(/^\/(?!api\/).*/, (_req, res) => {
        res.sendFile(path.join(frontendDistPath, 'index.html'));
    });
} else {
    app.get('/', (_req, res) => {
        res.json({ message: "Private Assistant API" });
    });
}
// ANY controller that calls `next(error)` will dump its error directly into this handler!
// (This MUST be defined after all our routes)
const errorMiddleware = require('./middleware/errorMiddleware');
app.use(errorMiddleware);


// -- 4. START THE SERVER & SYNC DB --
// .authenticate() tests the connection, .sync() ensures all models exist in SQL
const KnowledgeEntity = require('./models/KnowledgeEntity');
const Document = require('./models/Document');
const ChatTemplate = require('./models/ChatTemplate');

const DB_CONNECT_RETRIES = Number(process.env.DB_CONNECT_RETRIES || 30);
const DB_CONNECT_RETRY_DELAY_MS = Number(process.env.DB_CONNECT_RETRY_DELAY_MS || 2000);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDatabase() {
    for (let attempt = 1; attempt <= DB_CONNECT_RETRIES; attempt += 1) {
        try {
            await sequelize.authenticate();
            console.log(`✅ MySQL is reachable (attempt ${attempt}/${DB_CONNECT_RETRIES})`);
            return;
        } catch (error) {
            const isLastAttempt = attempt === DB_CONNECT_RETRIES;
            console.warn(
                `⏳ Waiting for MySQL... attempt ${attempt}/${DB_CONNECT_RETRIES} failed: ${error.message}`
            );
            if (isLastAttempt) {
                throw new Error(
                    `MySQL did not become ready after ${DB_CONNECT_RETRIES} attempts.`
                );
            }
            await sleep(DB_CONNECT_RETRY_DELAY_MS);
        }
    }
}

async function startServer() {
    try {
        await waitForDatabase();
        console.log("✅ Successfully connected to the MySQL Database via Sequelize!");

        // Ensure new RAG architecture tables exist
        await KnowledgeEntity.sync({ alter: true });
        await Document.sync({ alter: true });
        await ChatTemplate.sync({ alter: true });
        console.log('✅ Knowledge Platform Architecture synchronized in SQL');

        // Validate semantic route config at startup so invalid JSON fails fast.
        loadRouteConfig();
        console.log('✅ Semantic route config loaded and validated');

        // 0.0.0.0 = accept connections on all network interfaces (LAN + localhost). Client apps still call http://<this-machine-ip>:PORT, never 0.0.0.0.
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`🚀 Server is running on http://localhost:${PORT} (LAN: use this machine's IP + port ${PORT})`);
        });
    } catch (error) {
        console.error(`❌ Failed to connect to MySQL via Sequelize. ${error.message}`);
        process.exit(1);
    }
}

startServer();
