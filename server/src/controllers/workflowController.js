// =========================================================================
// WORKFLOW ENGINE CONTROLLER
// Handles defining multi-step automation pipelines and executing them!
// =========================================================================

const axios = require('axios');
const WorkflowTemplate = require('../models/WorkflowTemplate');
const WorkflowStep = require('../models/WorkflowStep');
const Job = require('../models/Job');
const NodeConfig = require('../models/NodeConfig'); // To run LLM tasks

// -------------------------------------------------------------------------
// 1. CREATE A NEW WORKFLOW (Admin Only)
// -------------------------------------------------------------------------
exports.createWorkflow = async (req, res, next) => {
    try {
        const { name, description, steps } = req.body;
        // Example 'steps' array: 
        // [ { step_order: 1, tool_type: 'llm-infer', system_prompt: 'Analyze this: {{user_input}}' } ]

        if (!name || !steps || !steps.length) {
            res.status(400);
            throw new Error("Workflow name and an array of steps are required.");
        }

        // Create the top-level template
        const template = await WorkflowTemplate.create({ name, description });

        // Loop through and save all attached steps dynamically!
        const savedSteps = [];
        for (const step of steps) {
            const savedStep = await WorkflowStep.create({
                workflow_id: template.id,
                step_order: step.step_order,
                tool_type: step.tool_type,
                system_prompt: step.system_prompt || '',
                parameters: step.parameters || {}
            });
            savedSteps.push(savedStep);
        }

        res.status(201).json({
            message: "Workflow Pipeline created successfully!",
            template,
            steps: savedSteps
        });
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 2. GET ALL WORKFLOWS (For Users to choose from)
// -------------------------------------------------------------------------
exports.getAllWorkflows = async (req, res, next) => {
    try {
        const templates = await WorkflowTemplate.findAll();
        res.status(200).json(templates);
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 3. RUN A WORKFLOW (The Engine execution!)
// -------------------------------------------------------------------------
exports.runWorkflow = async (req, res, next) => {
    try {
        const workflowId = req.params.id;
        const { input_data } = req.body; // What the user uploaded (e.g., raw text of a resume)

        // 1. Verify workflow exists
        const template = await WorkflowTemplate.findByPk(workflowId);
        if (!template) {
            res.status(404);
            throw new Error("Workflow not found.");
        }

        // 2. Load all steps ordered progressively (1, then 2, then 3...)
        const steps = await WorkflowStep.findAll({
            where: { workflow_id: workflowId },
            order: [['step_order', 'ASC']]
        });

        if (steps.length === 0) {
            res.status(400);
            throw new Error("This workflow has no steps programmed!");
        }

        // 3. Create a Job "Ticket" in the database tracking the execution status
        const job = await Job.create({
            user_id: req.user.id,
            workflow_id: workflowId,
            status: 'RUNNING'
        });

        // Current payload starts as what the user uploaded, but each step will modify it
        let currentPayload = input_data; 

        // 4. THE PIPELINE LOOP
        // We go step by step, taking the output of one and feeding it as input to the next!
        for (const step of steps) {
            console.log(`[Job ${job.id}] Executing Step ${step.step_order}: ${step.tool_type}`);

            // A. If the tool is supposed to call our AI Models:
            if (step.tool_type === 'llm-infer') {
                // Find ANY online node
                const node = await NodeConfig.findOne({ where: { is_online: true } });
                if (!node) throw new Error("No active AI nodes available to run this workflow step.");

                const targetUrl = `${node.host}:${node.port}/v1/chat/completions`;

                // Inject the incoming data payload directly into the Admin's system prompt!
                // Example: "Parse this resume: {{user_input}}" replaces {{user_input}} with our currentPayload
                const finalPrompt = step.system_prompt.replace('{{user_input}}', currentPayload);

                // Call the LLM (Wait fully for a complete response, no streaming for background workflows usually)
                const aiResponse = await axios({
                    method: 'post',
                    url: targetUrl,
                    data: {
                        model: node.model_name,
                        messages: [{ role: 'system', content: finalPrompt }],
                        // If Admin specified parameters (like JSON mode), attach them here!
                        response_format: step.parameters?.json_mode ? { type: "json_object" } : undefined
                    }
                });

                // The output of this step becomes the input for the next step loop!
                currentPayload = aiResponse.data.choices[0].message.content;
            }

            // B. If the tool is deterministic (like parsing a PDF tool layer we will build later)
            // else if (step.tool_type === 'pdf-parser') { currentPayload = await scanPdfMethod(currentPayload); }
        }

        // 5. Job Complete! Update Database Token
        job.status = 'COMPLETED';
        job.result_data = { final_output: currentPayload };
        job.completed_at = new Date();
        await job.save();

        res.status(200).json({
            message: "Workflow execution completed successfully!",
            job_id: job.id,
            final_result: currentPayload
        });

    } catch (error) {
        console.error("Workflow crashed:", error.message);
        // We should try to find the job ID and mark it FAILED if we had it in scope
        next(error);
    }
};
