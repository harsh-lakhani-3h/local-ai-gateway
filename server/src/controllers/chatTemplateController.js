// =========================================================================
// CHAT TEMPLATES CONTROLLER
// Handles logic for Admins defining standard personas/system prompts.
// =========================================================================

const ChatTemplate = require('../models/ChatTemplate');

// -------------------------------------------------------------------------
// 1. CREATE A NEW CHAT TEMPLATE (Admin Only)
// -------------------------------------------------------------------------
exports.createTemplate = async (req, res, next) => {
    try {
        const { name, system_instruction } = req.body;

        if (!name || !system_instruction) {
            res.status(400);
            throw new Error("Both name and system_instruction are required!");
        }

        // We know WHO is calling this because our 'protect' middleware 
        // attaches the user object to `req.user`!
        const template = await ChatTemplate.create({
            name: name,
            system_instruction: system_instruction,
            created_by: req.user.id // Link the template to the Admin who made it
        });

        res.status(201).json({
            message: "Chat Template created successfully!",
            template: template
        });
    } catch (error) {
        next(error); // Pass to global error handler
    }
};

// -------------------------------------------------------------------------
// 2. GET ALL ACTIVE TEMPLATES (For Users to choose from)
// -------------------------------------------------------------------------
exports.getAllTemplates = async (req, res, next) => {
    try {
        // Find all templates where is_active is true.
        // We probably don't want to send the raw system_instruction to users immediately 
        // (to keep prompts secret), but for simplicity, we'll return all fields here.
        const templates = await ChatTemplate.findAll({
            where: { is_active: true }
        });

        res.status(200).json(templates);
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 3. DEACTIVATE A TEMPLATE (Admin Only)
// -------------------------------------------------------------------------
exports.deactivateTemplate = async (req, res, next) => {
    try {
        const templateId = req.params.id;

        const template = await ChatTemplate.findByPk(templateId);
        
        if (!template) {
            res.status(404);
            throw new Error("Template not found!");
        }

        // Technically we 'deactivate' rather than DELETE, so historic chats 
        // that used this template don't crash.
        template.is_active = false;
        await template.save();

        res.status(200).json({
            message: "Template successfully deactivated."
        });
    } catch (error) {
        next(error);
    }
};
