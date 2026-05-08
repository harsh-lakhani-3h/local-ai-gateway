// =========================================================================
// AUTHENTICATION MIDDLEWARE
// Middleware functions run *before* the request reaches the final controller.
// This file checks if the user has a valid 'Login Badge' (JWT) sent in their headers.
// =========================================================================

const jwt = require('jsonwebtoken');

// 1. Verify User Token
exports.protect = (req, res, next) => {
    // Check if token exists in cookies, otherwise fallback to Authorization header
    let token = req.cookies.jwt;
    
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({ error: "Access denied. No token provided!" });
    }

    try {
        // Decode the token using our secret key
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Attach the decoded user info (id, email, role) to the 'req' object 
        // so the next functions can know WHO is making the request!
        req.user = decoded; 
        
        // Pass the baton to the next controller/function
        next();
    } catch (error) {
        res.status(401).json({ error: "Invalid or expired token." });
    }
};

// 2. Authorize Specific Roles (Admin Checking)
// This is a "factory" function that returns a customized middleware function.
exports.authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        // req.user was set by the protect middleware above!
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: `User role '${req.user ? req.user.role : 'Unknown'}' is not authorized to access this route.` });
        }
        next();
    };
};
