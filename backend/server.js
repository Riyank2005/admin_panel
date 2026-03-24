import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import compression from 'compression';
import { createServer } from 'http';
import { Server } from 'socket.io';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import gameRoutes from './routes/gameRoutes.js';
import userRoutes from './routes/userRoutes.js';
import systemRoutes from './routes/systemRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import userManagementRoutes from './routes/userManagementRoutes.js';
import gameModRoutes from './routes/gameModRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import apiKeyRoutes from './routes/apiKeyRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import tournamentRoutes from './routes/tournamentRoutes.js';


import reportRoutes from './routes/reportRoutes.js';
import backupRoutes from './routes/backupRoutes.js';

import { loginAdmin } from './controllers/adminAuthController.js';


// ... (existing imports)

// ...


import { handleGameSocket } from './socket/gameSocket.js';
import {
    apiLimiter,
    authLimiter,
    otpLimiter,
    passwordResetLimiter,
    helmetConfig,
    sanitizeInput,
    xssProtection,
    corsOptions,
    hppProtection
} from './middleware/security.js';
import config from './config/config.js';
import path from 'path';



// Connect to MongoDB
connectDB();

const app = express();
const httpServer = createServer(app);

// Socket.IO setup for real-time features
const io = new Server(httpServer, {
    cors: {
        origin: config.cors.origin,
        methods: ['GET', 'POST'],
        credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
});

// Store active WebSocket connections
global.io = io;
global.activeUsers = new Map();
global.activeAdmins = new Set();

io.on('connection', (socket) => {
    console.log(`[SOCKET] ⚡ New connection: ${socket.id}`);

    // Initialize game socket handlers
    handleGameSocket(io, socket);

    socket.on('admin:join', (adminId) => {
        global.activeUsers.set(adminId, socket.id);
        global.activeAdmins.add(socket.id);
        socket.join('admins');
        console.log(`[SOCKET] 👑 Admin ${adminId} joined`);

        // Notify other admins
        socket.to('admins').emit('admin:online', { adminId, socketId: socket.id });
    });

    socket.on('user:join', (userId) => {
        global.activeUsers.set(userId, socket.id);
        socket.join(`user:${userId}`);
        console.log(`[SOCKET] 👤 User ${userId} joined`);

        // Notify admins
        io.to('admins').emit('user:online', { userId, socketId: socket.id });
    });

    socket.on('game:join', (gameId) => {
        socket.join(`game:${gameId}`);
        console.log(`[SOCKET] 🎮 Joined game room: ${gameId}`);
    });

    socket.on('game:leave', (gameId) => {
        socket.leave(`game:${gameId}`);
        console.log(`[SOCKET] 🎮 Left game room: ${gameId}`);
    });

    socket.on('disconnect', () => {
        // Remove from active users
        for (const [userId, socketId] of global.activeUsers.entries()) {
            if (socketId === socket.id) {
                global.activeUsers.delete(userId);
                global.activeAdmins.delete(socket.id);
                console.log(`[SOCKET] ❌ User ${userId} disconnected`);

                // Notify admins
                io.to('admins').emit('user:offline', { userId });
                break;
            }
        }
    });

    socket.on('error', (error) => {
        console.error('[SOCKET] ⚠️ Error:', error);
    });
});

// Security Middleware - Helmet
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:", "blob:"],
            scriptSrc: ["'self'"],
            connectSrc: ["'self'", "ws:", "wss:", "http://localhost:*", "ws://localhost:*"],
            frameSrc: ["'none'"],
            objectSrc: ["'none'"]
        }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration - using imported corsOptions from security middleware
app.use(cors(corsOptions));

// Compression middleware - gzip/deflate
app.use(compression({
    filter: (req, res) => {
        if (req.headers['x-no-compression']) {
            return false;
        }
        return compression.filter(req, res);
    },
    level: 6
}));

// Body parser with size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Security Middleware - Apply comprehensive security measures
app.use(sanitizeInput); // Input sanitization
app.use(xssProtection); // XSS protection
app.use(hppProtection); // HTTP Parameter Pollution protection

// Rate limiting - Apply to all routes
app.use('/api/', apiLimiter);

// Specific rate limiting for sensitive routes
app.use('/api/auth/admin/login', authLimiter);
app.use('/api/auth/verify-otp', otpLimiter);
app.use('/api/auth/forgot-password', passwordResetLimiter);

// Request logging with performance tracking
app.use((req, res, next) => {
    const start = Date.now();
    const originalJson = res.json;

    res.json = function (data) {
        const duration = Date.now() - start;
        const logLevel = res.statusCode >= 400 ? '🔴' : res.statusCode >= 300 ? '🟡' : '🟢';
        console.log(`${logLevel} [${req.method}] ${req.url} - ${res.statusCode} - ${duration}ms`);
        return originalJson.call(this, data);
    };

    next();
});

// Trust proxy (important for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Health check endpoint
app.get('/api/ping', (req, res) => {
    res.json({
        status: 'ChessMaster Online',
        version: '1.0.1 (Backup Patch + Adjusted Routes)',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        activeConnections: global.activeUsers.size,
        activeAdmins: global.activeAdmins.size
    });
});


// Serve minimal OpenAPI JSON for docs
app.get('/api/docs', (req, res) => {
    res.sendFile(path.join(process.cwd(), 'backend', 'docs', 'swagger.json'));
});

// WebSocket status endpoint
app.get('/api/socket/status', (req, res) => {
    res.json({
        connected: io.engine.clientsCount,
        activeUsers: global.activeUsers.size,
        activeAdmins: global.activeAdmins.size
    });
});

// Serve static files from root 'public' directory (e.g., favicon)
app.use(express.static(path.join(process.cwd(), 'public')));

// Root Route - Tactical Status Dashboard
app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>NEXUS PRO | API Terminal</title>
            <style>
                body { 
                    background: #020617; 
                    color: #94a3b8; 
                    font-family: 'JetBrains Mono', 'Fira Code', monospace;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                    overflow: hidden;
                }
                .container {
                    border: 1px solid #1e293b;
                    padding: 2rem;
                    background: rgba(15, 23, 42, 0.8);
                    box-shadow: 0 0 40px rgba(56, 189, 248, 0.1);
                    border-radius: 8px;
                    max-width: 600px;
                    width: 90%;
                    position: relative;
                }
                .status-line {
                    display: flex;
                    align-items: center;
                    margin-bottom: 1rem;
                }
                .dot {
                    height: 10px;
                    width: 10px;
                    background-color: #10b981;
                    border-radius: 50%;
                    display: inline-block;
                    margin-right: 10px;
                    box-shadow: 0 0 10px #10b981;
                    animation: pulse 2s infinite;
                }
                h1 { color: #f8fafc; font-size: 1.2rem; margin: 0; letter-spacing: 2px; }
                p { font-size: 0.9rem; line-height: 1.6; }
                .meta { color: #38bdf8; font-size: 0.8rem; border-top: 1px solid #1e293b; padding-top: 1rem; margin-top: 1rem; }
                @keyframes pulse {
                    0% { opacity: 1; }
                    50% { opacity: 0.4; }
                    100% { opacity: 1; }
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="status-line">
                    <span class="dot"></span>
                    <h1>CHESS ADMIN PANEL: MASTER CONTROL ONLINE</h1>
                </div>
                <p>Tactical API Gateway is active and receiving commands. Secure authorization is required for high-level operations.</p>
                <div class="meta">
                    [SYSTEM STATUS: OPERATIONAL]<br>
                    [VITE_FRONTEND: http://localhost:5173]<br>
                    [API_ROOT: /api/ping]
                </div>
            </div>
        </body>
        </html>
    `);
});

// Routes
app.post('/api/auth/admin/login', loginAdmin);
app.use('/api/auth', authRoutes);
app.use('/api/game-moderation', gameModRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/users/management', userManagementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/tournaments', tournamentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/backup', backupRoutes);





// --- Production: Serving Frontend ---
if (process.env.NODE_ENV === 'production') {
    const __dirname = path.resolve();
    app.use(express.static(path.join(__dirname, 'dist')));

    app.get('*', (req, res, next) => {
        if (!req.path.startsWith('/api')) {
            res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
        } else {
            next();
        }
    });
}
// ----------------------------------

// 404 Handler
app.use((req, res) => {
    console.warn(`[404] Route not found: ${req.method} ${req.url}`);
    res.status(404).json({
        error: 'Route not found',
        path: req.url,
        method: req.method,
        timestamp: new Date().toISOString()
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('[ERROR] 🔥', err);

    // Don't leak error details in production
    const isDev = process.env.NODE_ENV !== 'production';

    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        ...(isDev && {
            stack: err.stack,
            details: err.details
        }),
        timestamp: new Date().toISOString()
    });
});

const PORT = config.port;

// Use httpServer instead of app.listen to support WebSocket
httpServer.listen(PORT, () => {
    console.log(`\n`);
    console.log(`╔════════════════════════════════════════════════════════╗`);
    console.log(`║                                                        ║`);
    console.log(`║        🎮 NEXUS PRO - MASTER CONTROL ONLINE 🎮        ║`);
    console.log(`║                                                        ║`);
    console.log(`╠════════════════════════════════════════════════════════╣`);
    console.log(`║  🚀 Server Status: ACTIVE                              ║`);
    console.log(`║  🌐 Port: ${PORT.toString().padEnd(47)}║`);
    console.log(`║  📡 API Endpoint: http://localhost:${PORT.toString().padEnd(19)}║`);
    console.log(`║  ⚡ WebSocket: ENABLED                                 ║`);
    console.log(`║  🔐 Security: HARDENED                                 ║`);
    console.log(`║  🔒 OTP System: ENABLED                                ║`);
    console.log(`║  📊 Database: MongoDB Connected                        ║`);
    console.log(`║  🗜️  Compression: ENABLED                               ║`);
    console.log(`╚════════════════════════════════════════════════════════╝`);
    console.log(`\n`);
    console.log(`✅ Ready to receive tactical commands...\n`);
});

// Handle port errors
httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n[ERROR] ❌ Port ${PORT} is already in use!`);
        console.error('Solution options:');
        console.error(`1. Kill existing process: netstat -ano | findstr :${PORT}`);
        console.error(`2. Use a different port: set PORT=5001 && npm run server`);
        console.error(`3. Wait 30 seconds and try again\n`);
        process.exit(1);
    } else if (err.code === 'EACCES') {
        console.error(`\n[ERROR] ❌ Permission denied on port ${PORT}`);
        console.error('Try using a port above 1024 or run with administrator privileges\n');
        process.exit(1);
    } else {
        console.error('[ERROR] ❌ Server error:', err);
        process.exit(1);
    }
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('\n[SHUTDOWN] 🛑 SIGTERM received, shutting down gracefully...');
    httpServer.close(() => {
        console.log('[SHUTDOWN] ✅ Server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('\n[SHUTDOWN] 🛑 SIGINT received, shutting down gracefully...');
    httpServer.close(() => {
        console.log('[SHUTDOWN] ✅ Server closed');
        process.exit(0);
    });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('[FATAL] 💀 Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('[FATAL] 💀 Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});
