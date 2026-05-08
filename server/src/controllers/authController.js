const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// -------------------------------------------------------------------------
// 1. REGISTER A NEW USER
// -------------------------------------------------------------------------
exports.registerUser = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400);
            throw new Error("Email and password are required!");
        }

        const userExists = await User.findOne({ where: { email } });
        if (userExists) {
            res.status(400);
            throw new Error("User already exists with this email!");
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            email: email,
            password_hash: hashedPassword,
            // Public registration must never create admins.
            role: 'USER',
        });

        // Automatically log them in by issuing a token
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.cookie('jwt', token, {
            httpOnly: true,
            secure: false, // set to true in production with HTTPS
            maxAge: 24 * 60 * 60 * 1000 // 1 day
        });

        res.status(201).json({ 
            message: "User registered successfully!", 
            user: { id: user.id, email: user.email, role: user.role }
        });
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 2. LOGIN AN EXISTING USER
// -------------------------------------------------------------------------
exports.loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400);
            throw new Error("Email and password are required!");
        }

        const user = await User.findOne({ where: { email } });

        if (!user) {
            res.status(401);
            throw new Error("Invalid email or password!");
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        
        if (!isMatch) {
            res.status(401);
            throw new Error("Invalid email or password!");
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        // SEND TOKEN VIA HTTP-ONLY COOKIE INSTEAD OF JSON
        res.cookie('jwt', token, {
            httpOnly: true,
            secure: false, // Set to true if using HTTPS
            maxAge: 24 * 60 * 60 * 1000 // 1 Day
        });

        res.json({
            message: "Login successful!",
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error); 
    }
};

// -------------------------------------------------------------------------
// 3. GET CURRENT USER (For Persistence)
// -------------------------------------------------------------------------
exports.getMe = async (req, res, next) => {
    try {
        // req.user is set by the protect middleware based on the JWT cookie
        res.json(req.user);
    } catch (error) {
        next(error);
    }
};

// -------------------------------------------------------------------------
// 4. LOGOUT USER
// -------------------------------------------------------------------------
exports.logoutUser = async (req, res, next) => {
    try {
        res.cookie('jwt', '', {
            httpOnly: true,
            expires: new Date(0)
        });
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        next(error);
    }
};
