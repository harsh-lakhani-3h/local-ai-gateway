// =========================================================================
// NODE MANAGEMENT CONTROLLER
// Replaces the old `nodes_manager.py`. Admins can dynamically register
// new AI inference endpoints directly into the database.
// =========================================================================

const NodeConfig = require('../models/NodeConfig');

// -------------------------------------------------------------------------
// 1. REGISTER A NEW LLM NODE (Admin Only)
// -------------------------------------------------------------------------
exports.addNode = async (req, res, next) => {
    try {
        const { model_name, host, port, max_load_capacity, supports_json_mode } = req.body;

        if (!model_name || !host || !port) {
            res.status(400);
            throw new Error("Model name, host URL, and port are required!");
        }

        const newNode = await NodeConfig.create({
            model_name,
            host,
            port,
            max_load_capacity: max_load_capacity || 10,
            supports_json_mode: supports_json_mode || false,
            is_online: true // Assume it's online by default when added
        });

        res.status(201).json({
            message: "AI Node registered successfully!",
            node: newNode
        });
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 2. GET ALL ACTIVE NODES (Internal System / Admin View)
// -------------------------------------------------------------------------
exports.getAllNodes = async (req, res, next) => {
    try {
        // This will be used by our Load Balancer to find available servers later!
        const nodes = await NodeConfig.findAll();
        
        res.status(200).json(nodes);
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 3. GET AVAILABLE MODELS FOR USER CHAT DROPDOWN
// -------------------------------------------------------------------------
exports.getAvailableModels = async (req, res, next) => {
    try {
        const nodes = await NodeConfig.findAll({
            where: { is_online: true },
            attributes: ['model_name']
        });

        const uniqueModels = [...new Set(nodes.map((n) => n.model_name).filter(Boolean))];
        res.status(200).json(uniqueModels);
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 4. TOGGLE NODE STATUS (Admin Only)
// -------------------------------------------------------------------------
exports.toggleNodeStatus = async (req, res, next) => {
    try {
        const nodeId = req.params.id;
        const { is_online } = req.body; // e.g., { "is_online": false }

        const node = await NodeConfig.findByPk(nodeId);
        
        if (!node) {
            res.status(404);
            throw new Error("AI Node not found!");
        }

        // Update the status in the DB
        node.is_online = is_online;
        await node.save();

        res.status(200).json({
            message: `Node ${node.model_name} is now ${is_online ? 'ONLINE' : 'OFFLINE'}.`,
            node: node
        });
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 5. UPDATE NODE (metadata — matches `node_configs` schema)
// -------------------------------------------------------------------------
exports.updateNode = async (req, res, next) => {
    try {
        const nodeId = parseInt(req.params.id, 10);
        if (Number.isNaN(nodeId)) {
            return res.status(400).json({ message: 'Invalid node id' });
        }

        const node = await NodeConfig.findByPk(nodeId);
        if (!node) {
            return res.status(404).json({ message: 'AI Node not found' });
        }

        const { model_name, host, port, max_load_capacity, supports_json_mode } = req.body;

        if (!model_name || !host || port === undefined || port === '') {
            return res.status(400).json({ message: 'Model name, host, and port are required' });
        }

        const portNum = parseInt(port, 10);
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
            return res.status(400).json({ message: 'Port must be an integer between 1 and 65535' });
        }

        let maxCap =
            max_load_capacity !== undefined && max_load_capacity !== ''
                ? parseInt(max_load_capacity, 10)
                : node.max_load_capacity;
        if (!Number.isInteger(maxCap) || maxCap < 1) {
            return res.status(400).json({ message: 'max_load_capacity must be a positive integer' });
        }

        const jsonMode =
            supports_json_mode === true ||
            supports_json_mode === 'true' ||
            supports_json_mode === 1;

        await node.update({
            model_name: String(model_name).trim().slice(0, 100),
            host: String(host).trim().slice(0, 255),
            port: portNum,
            max_load_capacity: maxCap,
            supports_json_mode: jsonMode,
        });

        res.status(200).json(node);
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 6. DELETE NODE
// -------------------------------------------------------------------------
exports.deleteNode = async (req, res, next) => {
    try {
        const nodeId = parseInt(req.params.id, 10);
        if (Number.isNaN(nodeId)) {
            return res.status(400).json({ message: 'Invalid node id' });
        }

        const node = await NodeConfig.findByPk(nodeId);
        if (!node) {
            return res.status(404).json({ message: 'AI Node not found' });
        }

        await node.destroy();
        res.status(200).json({ message: 'Node removed', id: nodeId });
    } catch (error) {
        next(error);
    }
};
