const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const adminAuth = authorizeRoles('ADMIN', 'SUPER_ADMIN');

router.use(protect);
router.use(adminAuth);

router.post('/', userController.createUser);
router.get('/', userController.listUsers);
router.patch('/:id', userController.updateUserRole);
router.delete('/:id', userController.deleteUser);

module.exports = router;
