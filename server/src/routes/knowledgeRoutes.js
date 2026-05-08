const express = require('express');
const router = express.Router();
const knowledgeController = require('../controllers/knowledgeController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const multer = require('multer');

// Admin only mapping
router.use(protect);

// Users can read entities, Admins can read/write them
router.get('/entities', knowledgeController.getEntities);

const adminAuth = authorizeRoles('ADMIN', 'SUPER_ADMIN');

router.post('/entities', adminAuth, knowledgeController.createEntity);
router.patch('/entities/:id', adminAuth, knowledgeController.updateEntity);
router.delete('/entities/:id', adminAuth, knowledgeController.deleteEntity);

router.get('/documents', adminAuth, knowledgeController.getDocuments);
router.delete('/documents/:id', adminAuth, knowledgeController.deleteDocument);

const upload = multer({ dest: '/tmp/' });
router.post('/documents/upload', adminAuth, upload.single('document'), knowledgeController.uploadDocument);

module.exports = router;
