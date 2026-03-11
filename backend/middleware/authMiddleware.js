import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import Player from '../models/Player.js';
import config from '../config/config.js';

export const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, config.jwtSecret);

            console.log(`[AUTH DEBUG] Verifying token for ID: ${decoded.id}`);

            // Try to find in Admin domain first
            let user = await Admin.findById(decoded.id).select('-password');

            // If not an admin, check Player domain
            if (!user) {
                console.log(`[AUTH DEBUG] ID ${decoded.id} not found in Admin, checking Player collection...`);
                user = await Player.findById(decoded.id).select('-password');
            }

            if (!user) {
                console.warn(`[AUTH DEBUG] ID ${decoded.id} NOT FOUND in any collection. This usually happens after a database switch.`);
                return res.status(401).json({
                    message: 'Session invalid: User not found in current database. Please log out and back in.',
                    code: 'USER_NOT_FOUND'
                });
            }

            req.user = user;
            console.log(`[AUTH DEBUG] User authorized: ${user.username} (Role: ${user.role || 'player'})`);
            return next();
        } catch (error) {
            console.error('[AUTH ERROR] 🚨 Token verification failed:', error.message);
            return res.status(401).json({
                message: 'Session expired or invalid. Please log in again.',
                code: 'TOKEN_INVALID'
            });
        }
    }

    // If no token, reject the request
    console.warn(`[AUTH] Unauthorized access attempt: No token provided for ${req.originalUrl}`);
    return res.status(401).json({
        message: 'Not authorized, no token provided',
        code: 'TOKEN_MISSING'
    });
};

export const admin = (req, res, next) => {
    // If user exists and either has role 'admin' or belongs to Admin collection
    if (req.user && (req.user.role === 'admin' || req.user.clearanceLevel)) {
        next();
    } else {
        res.status(401).json({ message: 'Not authorized: High Clearance Required' });
    }
};

// Role-based permission middleware
export const requirePermission = (requiredLevel) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Not authenticated' });
        }

        const userLevel = req.user.clearanceLevel || 'MODERATOR';
        const levels = { 'SUPPORT': 1, 'MODERATOR': 2, 'SUPER_ADMIN': 3 };

        if (levels[userLevel] >= levels[requiredLevel]) {
            next();
        } else {
            res.status(403).json({ message: `Insufficient clearance. Required: ${requiredLevel}` });
        }
    };
};

// Check if user has specific permission
export const hasPermission = (user, permission) => {
    if (!user || !user.clearanceLevel) return false;

    const permissions = {
        'SUPER_ADMIN': ['all'],
        'MODERATOR': ['view', 'edit', 'ban', 'delete_user', 'manage_games'],
        'SUPPORT': ['view', 'edit']
    };

    const userPerms = permissions[user.clearanceLevel] || [];
    return userPerms.includes('all') || userPerms.includes(permission);
};
