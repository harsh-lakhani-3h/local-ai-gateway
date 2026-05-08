// =========================================================================
// GLOBAL ERROR HANDLER MIDDLEWARE
// Instead of crushing the app when an unexpected error happens, 
// this centralizes it and sends a clean JSON response back!
// =========================================================================

const fs = require('fs');

const errorHandler = (err, req, res, next) => {
    fs.appendFileSync('/tmp/err.log', `\n[GLOBAL ERROR] Date: ${new Date().toISOString()}\nError: ${err.message}\nStack: ${err.stack}\n`);
    
    console.error("🔥 Error Caught:", err.message);
    console.error(err.stack); // This prints the path of the crash in console

    const statusCode = res.statusCode ? res.statusCode : 500;

    // Prevent "Cannot set headers after they are sent to the client" for SSE/error races.
    if (res.headersSent) {
        return next(err);
    }

    res.status(statusCode).json({
        message: err.message,
        // Only show the detailed stack trace if we are strictly in "development" mode
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};

module.exports = errorHandler;
