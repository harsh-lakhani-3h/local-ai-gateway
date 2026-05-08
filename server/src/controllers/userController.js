const User = require('../models/User');
const bcrypt = require('bcrypt');

const ROLES = ['USER', 'ADMIN', 'SUPER_ADMIN'];

exports.createUser = async (req, res, next) => {
    try {
        const { email, password, role } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const requestedRole = role || 'USER';
        if (!ROLES.includes(requestedRole)) {
            return res.status(400).json({ message: 'Invalid role. Use USER, ADMIN, or SUPER_ADMIN.' });
        }
        if (requestedRole === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ message: 'Only a super admin can create a super admin account.' });
        }

        const existing = await User.findOne({ where: { email } });
        if (existing) {
            return res.status(400).json({ message: 'User already exists with this email!' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            email,
            password_hash: hashedPassword,
            role: requestedRole,
        });

        res.status(201).json({
            id: user.id,
            email: user.email,
            role: user.role,
        });
    } catch (err) {
        next(err);
    }
};

exports.listUsers = async (req, res, next) => {
    try {
        const users = await User.findAll({
            attributes: ['id', 'email', 'role'],
            order: [['id', 'DESC']],
        });
        res.json(users);
    } catch (err) {
        next(err);
    }
};

exports.updateUserRole = async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        const { role } = req.body;

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'Invalid user id' });
        }
        if (!role || !ROLES.includes(role)) {
            return res.status(400).json({ message: 'Invalid role. Use USER, ADMIN, or SUPER_ADMIN.' });
        }
        if (id === Number(req.user.id)) {
            return res.status(403).json({ message: 'You cannot change your own role.' });
        }

        const target = await User.findByPk(id);
        if (!target) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ message: 'Only a super admin can assign the super admin role.' });
        }
        if (target.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ message: 'Only a super admin can modify a super admin account.' });
        }

        await target.update({ role });
        res.json({
            id: target.id,
            email: target.email,
            role: target.role,
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteUser = async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'Invalid user id' });
        }
        if (id === Number(req.user.id)) {
            return res.status(403).json({ message: 'You cannot delete your own account.' });
        }

        const target = await User.findByPk(id);
        if (!target) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (target.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ message: 'Only a super admin can delete a super admin account.' });
        }

        await target.destroy();
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        next(err);
    }
};
